// Shared by every path that changes a user's password (self-service reset,
// admin issue/reset, bulk reset) — one rule, one place, so the 15-day
// cooldown can't drift between flows.
export const PASSWORD_RESET_COOLDOWN_DAYS = 15;

const COOLDOWN_MS = PASSWORD_RESET_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;

// Returns the timestamp the user becomes eligible again, or null if they're
// not in cooldown (never reset, or the cooldown has already elapsed).
export const nextEligiblePasswordResetAt = (
  lastPasswordResetAt: Date | null | undefined,
): Date | null => {
  if (!lastPasswordResetAt) return null;
  const nextEligible = new Date(lastPasswordResetAt.getTime() + COOLDOWN_MS);
  return nextEligible > new Date() ? nextEligible : null;
};

export const cooldownMessage = (nextEligibleAt: Date) =>
  `This account's password was reset recently. It can be reset again starting ${nextEligibleAt.toLocaleDateString(
    "en-US",
    { year: "numeric", month: "long", day: "numeric" },
  )}.`;
