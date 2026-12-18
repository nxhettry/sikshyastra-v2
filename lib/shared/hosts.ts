/**
 * Which part of the product a host serves (design §4.1). Pure: the proxy, the school-address page
 * and tests share it. `appDomain` is APP_DOMAIN, e.g. `sikshyastra.com` or `lvh.me:3000`.
 */

/** Same rule as the `schools_slug_chk` constraint. */
export const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,28})[a-z0-9]$/;

/** Subdomains a school can never take. */
export const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  "admin", "api", "app", "assets", "auth", "blog", "cdn", "console", "dashboard", "demo", "dev", "docs",
  "help", "id", "login", "mail", "media", "platform", "portal", "root", "smtp", "staging", "static",
  "status", "support", "test", "www",
]);

export const isValidSlug = (slug: string): boolean =>
  SLUG_PATTERN.test(slug) && !slug.includes("--") && !RESERVED_SLUGS.has(slug);

export type HostKind =
  | { kind: "site" }
  | { kind: "www" }
  | { kind: "console" }
  | { kind: "school"; slug: string }
  /** Possibly a school's own domain; only the database can tell. */
  | { kind: "custom"; host: string }
  | { kind: "unknown" };

const HOST_PATTERN = /^[a-z0-9.-]+(?::\d{1,5})?$/;

export const normalizeHost = (host: string | null | undefined): string | null => {
  const value = host?.trim().toLowerCase().replace(/\.$/, "");
  return value && HOST_PATTERN.test(value) ? value : null;
};

export const classifyHost = (rawHost: string | null | undefined, appDomain: string): HostKind => {
  const host = normalizeHost(rawHost);
  if (!host) return { kind: "unknown" };
  if (host === appDomain) return { kind: "site" };

  const suffix = `.${appDomain}`;
  if (host.endsWith(suffix)) {
    const label = host.slice(0, -suffix.length);
    if (label === "www") return { kind: "www" };
    if (label === "console") return { kind: "console" };
    return isValidSlug(label) ? { kind: "school", slug: label } : { kind: "unknown" };
  }
  // Bare IPs and localhost never belong to a school.
  if (/^[\d.]+(?::\d+)?$/.test(host) || host.startsWith("localhost")) return { kind: "unknown" };
  return { kind: "custom", host };
};

/** `<slug>.APP_DOMAIN` as a URL origin. */
export const schoolOrigin = (slug: string, appDomain: string, protocol: "http" | "https"): string =>
  `${protocol}://${slug}.${appDomain}`;

/**
 * The school slug in what someone typed as their school's address: `koshi`,
 * `koshi.sikshyastra.com` or a pasted `https://koshi.sikshyastra.com/login`. Null if not a valid slug.
 */
export const slugFromAddress = (input: string, appDomain: string): string | null => {
  let value = input.trim().toLowerCase();
  value = value.replace(/^[a-z]+:\/\//, "").split(/[/?#]/)[0] ?? "";
  const bareDomain = appDomain.replace(/:\d+$/, "");
  for (const suffix of [`.${appDomain}`, `.${bareDomain}`]) {
    if (value.endsWith(suffix)) value = value.slice(0, -suffix.length);
  }
  return isValidSlug(value) ? value : null;
};
