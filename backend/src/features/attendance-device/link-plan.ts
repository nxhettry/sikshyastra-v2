import type { LinkTransition, UserLinkChange } from "./attendance-device.repo";

export interface DesiredLink {
  userId: string;
  deviceUserId: string | null;
}

export type LinkConflictReason = "id_taken" | "duplicate_id" | "duplicate_user";

export interface LinkConflict {
  userId: string;
  deviceUserId: string | null;
  reason: LinkConflictReason;
  heldByUserId?: string;
}

export interface LinkPlan {
  userChanges: UserLinkChange[];
  transitions: LinkTransition[];
  conflicts: LinkConflict[];
}

export interface PlanInput {
  desired: DesiredLink[];
  /** Current biometricId of every user in `desired`. */
  currentIdByUser: Map<string, string | null>;
  /** Current holder of every device ID that `desired` names. */
  holderById: Map<string, string>;
  /** Cut-off for punches moving from one person to another; null moves all. */
  moveSince: Date | null;
}

/**
 * Works out the final link state and the punch moves for a set of desired
 * links, applied together so swaps inside the set are allowed.
 *
 * Punch rules:
 * - ID gained while free: its unlinked punches attach to the new holder.
 * - ID moved A → B: A's punches from `moveSince` move to B, earlier ones stay with A.
 * - ID dropped by someone left with no ID (unlink): all its punches become unlinked.
 * - ID dropped by someone who got another ID (change): they keep the old punches.
 */
export const planLinks = ({ desired, currentIdByUser, holderById, moveSince }: PlanInput): LinkPlan => {
  const conflicts: LinkConflict[] = [];

  const seenUsers = new Set<string>();
  const finalIdByUser = new Map<string, string | null>();
  for (const row of desired) {
    if (seenUsers.has(row.userId)) {
      conflicts.push({ userId: row.userId, deviceUserId: row.deviceUserId, reason: "duplicate_user" });
      continue;
    }
    seenUsers.add(row.userId);
    finalIdByUser.set(row.userId, row.deviceUserId);
  }

  const claims = new Map<string, string[]>();
  for (const [userId, deviceUserId] of finalIdByUser) {
    if (deviceUserId) claims.set(deviceUserId, [...(claims.get(deviceUserId) ?? []), userId]);
  }
  for (const [deviceUserId, userIds] of claims) {
    if (userIds.length > 1) {
      for (const userId of userIds) conflicts.push({ userId, deviceUserId, reason: "duplicate_id" });
    }
  }

  // A holder outside the set keeps their ID, so claiming it is a conflict.
  for (const [deviceUserId, userIds] of claims) {
    const holder = holderById.get(deviceUserId);
    if (holder && !finalIdByUser.has(holder)) {
      for (const userId of userIds) conflicts.push({ userId, deviceUserId, reason: "id_taken", heldByUserId: holder });
    }
  }

  const userChanges: UserLinkChange[] = [...finalIdByUser].map(([userId, after]) => ({
    userId,
    before: currentIdByUser.get(userId) ?? null,
    after,
  }));

  const oldHolder = new Map<string, string>();
  const newHolder = new Map<string, string>();
  for (const change of userChanges) {
    if (change.before) oldHolder.set(change.before, change.userId);
    if (change.after) newHolder.set(change.after, change.userId);
  }
  for (const [deviceUserId, holder] of holderById) {
    if (!finalIdByUser.has(holder)) {
      oldHolder.set(deviceUserId, holder);
      newHolder.set(deviceUserId, holder);
    }
  }

  const transitions: LinkTransition[] = [];
  for (const deviceUserId of new Set([...oldHolder.keys(), ...newHolder.keys()])) {
    const from = oldHolder.get(deviceUserId) ?? null;
    const to = newHolder.get(deviceUserId) ?? null;
    if (from === to) continue;

    if (from && to) {
      transitions.push({ deviceUserId, fromUserId: from, toUserId: to, since: moveSince });
    } else if (to) {
      transitions.push({ deviceUserId, fromUserId: null, toUserId: to, since: null });
    } else if (from && !finalIdByUser.get(from)) {
      transitions.push({ deviceUserId, fromUserId: from, toUserId: null, since: null });
    }
  }

  return { userChanges, transitions, conflicts };
};
