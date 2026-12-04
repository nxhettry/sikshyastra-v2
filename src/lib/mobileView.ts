// Lets a dual-access user (principal/viceprincipal/coordinator) explicitly
// opt back into the mobile PWA view after being auto-redirected to /admin on
// a desktop-sized screen. Scoped to sessionStorage so the override only
// lasts for the current tab/session and doesn't survive a fresh login.
const MOBILE_VIEW_OVERRIDE_KEY = "sikshyastra:forceMobileView";

export const enableMobileViewOverride = (): void => {
  try {
    sessionStorage.setItem(MOBILE_VIEW_OVERRIDE_KEY, "1");
  } catch {
    // sessionStorage unavailable (e.g. private browsing) — override just won't stick.
  }
};

export const clearMobileViewOverride = (): void => {
  try {
    sessionStorage.removeItem(MOBILE_VIEW_OVERRIDE_KEY);
  } catch {
    // ignore
  }
};

export const hasMobileViewOverride = (): boolean => {
  try {
    return sessionStorage.getItem(MOBILE_VIEW_OVERRIDE_KEY) === "1";
  } catch {
    return false;
  }
};
