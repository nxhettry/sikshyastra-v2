import "server-only";
import { conflict } from "./errors";

export const STALE_MESSAGE = "This record was changed by someone else. Reload and try again.";

/** `where` for a versioned update: the row and the version the client last saw. */
export const atVersion = <W extends object>(where: W, version: number) => ({ ...where, version });

/** `data` fragment that bumps the version alongside a change. */
export const nextVersion = { version: { increment: 1 } } as const;

/** After `updateMany({ where: atVersion(...) })`: no row matched means the client was stale. */
export const assertUpdated = ({ count }: { count: number }, message = STALE_MESSAGE): void => {
  if (count === 0) throw conflict(message, { reason: "STALE_VERSION" });
};
