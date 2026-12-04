// Per-user, per-device prompt bookkeeping. Storage can be unavailable
// (private mode, blocked site data), in which case the prompt just behaves
// as if it's the first launch.
const SEEN_KEY = (userId: string) => `push-prompt-seen:${userId}`;
const SNOOZE_KEY = (userId: string) => `push-banner-snoozed-until:${userId}`;

export const REMINDER_SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;

const read = (key: string) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key: string, value: string) => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore — see note above
  }
};

export const hasSeenPrompt = (userId: string) => read(SEEN_KEY(userId)) === "1";
export const markPromptSeen = (userId: string) => write(SEEN_KEY(userId), "1");

export const isReminderSnoozed = (userId: string) => Number(read(SNOOZE_KEY(userId)) ?? 0) > Date.now();
export const snoozeReminder = (userId: string) =>
  write(SNOOZE_KEY(userId), String(Date.now() + REMINDER_SNOOZE_MS));
