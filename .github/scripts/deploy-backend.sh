#!/usr/bin/env bash
#
# Deploys the backend image built by .github/workflows/deploy-backend.yml.
#
# Executed on the VPS via `ssh ... bash -s`, with its inputs prepended as
# `export` lines by the workflow. Because the script itself arrives on stdin,
# every command that could consume stdin must be given -T or a pipe of its own,
# or it will swallow the rest of this file.
set -Eeuo pipefail

: "${IMAGE_NAME:?IMAGE_NAME is required}"
: "${IMAGE_TAG:?IMAGE_TAG is required}"
: "${APP_DIR:?APP_DIR is required}"
: "${BACKUP_DIR:?BACKUP_DIR is required}"

readonly COMPOSE_FILE="docker-compose.prod.yml"
readonly BACKEND_DIR="$APP_DIR/backend"
readonly ENV_FILE="$BACKEND_DIR/.env"
readonly STATE_FILE="$APP_DIR/.last-good-image-tag"
readonly API_CONTAINER="sikshyastra-api"
readonly BACKUP_RETENTION_DAYS=14
readonly HEALTH_ATTEMPTS=36
readonly HEALTH_INTERVAL=5

# Consumed by docker-compose.prod.yml interpolation.
export API_IMAGE="$IMAGE_NAME"
export IMAGE_TAG

compose() { docker compose -f "$COMPOSE_FILE" "$@"; }
log() { printf '\n==> %s\n' "$*"; }

trap 'docker logout ghcr.io >/dev/null 2>&1 || true' EXIT

# --- preflight ---------------------------------------------------------------

if [ ! -f "$ENV_FILE" ]; then
  echo "Missing $ENV_FILE. It is git-ignored and maintained by hand on this host; create it before deploying." >&2
  exit 1
fi

log "Syncing repository to $IMAGE_TAG"
git -C "$APP_DIR" fetch --prune origin
# `reset --hard` rewrites tracked files only, so the hand-managed backend/.env
# is left untouched. Never add `git clean` here — it would delete that file.
git -C "$APP_DIR" reset --hard "$IMAGE_TAG"

cd "$BACKEND_DIR"

PREVIOUS_TAG="$(cat "$STATE_FILE" 2>/dev/null || true)"

# --- image -------------------------------------------------------------------

if [ -n "${REGISTRY_TOKEN:-}" ]; then
  log "Authenticating to ghcr.io"
  printf '%s' "$REGISTRY_TOKEN" | docker login ghcr.io -u "${REGISTRY_USER:-x-access-token}" --password-stdin
fi

log "Pulling $IMAGE_NAME:$IMAGE_TAG"
docker pull "$IMAGE_NAME:$IMAGE_TAG"

# --- database ----------------------------------------------------------------

log "Starting postgres"
compose up -d --wait postgres

log "Backing up database"
mkdir -p "$BACKUP_DIR"
backup_path="$BACKUP_DIR/$(date -u +%Y%m%dT%H%M%SZ)-${IMAGE_TAG:0:12}.sql.gz"
# Credentials are read from the postgres container's own environment so this
# script never has to parse the .env file.
#
# `</dev/null` is required: this whole script arrives on the SSH session's
# stdin, and `docker compose exec` attaches stdin by default regardless of
# `-T` (which only skips TTY allocation) — without it, this command silently
# drains the rest of the script from that stream, and everything after it
# (migrate, release, health check) never runs even though the job exits 0.
if compose exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB"' </dev/null | gzip > "$backup_path"; then
  echo "Backup written to $backup_path"
  find "$BACKUP_DIR" -name '*.sql.gz' -mtime "+$BACKUP_RETENTION_DAYS" -delete
else
  rm -f "$backup_path"
  echo "Database backup failed — aborting before migrations ran." >&2
  exit 1
fi

# Migrations run as a one-shot container rather than in the API's start command,
# so a failed migration fails the deploy instead of crash-looping the API.
# `</dev/null` for the same reason as the backup step above — `docker compose
# run` attaches stdin by default too.
log "Applying migrations"
compose run --rm -T migrate </dev/null

# --- release -----------------------------------------------------------------

log "Starting API on $IMAGE_TAG"
compose up -d --remove-orphans api

log "Waiting for the API to report healthy"
healthy=0
for _ in $(seq 1 "$HEALTH_ATTEMPTS"); do
  state="$(docker inspect \
    --format '{{.State.Status}}:{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' \
    "$API_CONTAINER" 2>/dev/null || echo 'missing:none')"
  if [ "$state" = "running:healthy" ]; then
    healthy=1
    break
  fi
  sleep "$HEALTH_INTERVAL"
done

if [ "$healthy" -ne 1 ]; then
  log "Health check failed (last state: ${state:-unknown}) — last 100 log lines"
  compose logs --tail=100 api || true

  if [ -n "$PREVIOUS_TAG" ] && [ "$PREVIOUS_TAG" != "$IMAGE_TAG" ]; then
    log "Rolling back to $PREVIOUS_TAG"
    echo "WARNING: migrations applied by this deploy are NOT reverted. Restore $backup_path by hand if the rollback is not enough." >&2
    export IMAGE_TAG="$PREVIOUS_TAG"
    compose up -d api || true
  else
    echo "No previously known-good image recorded — leaving the failed container in place." >&2
  fi

  exit 1
fi

log "Deployment successful"
printf '%s\n' "$IMAGE_TAG" > "$STATE_FILE"
# `until` keeps the last week of images so a rollback target always exists.
docker image prune -af --filter 'until=168h' >/dev/null || true
