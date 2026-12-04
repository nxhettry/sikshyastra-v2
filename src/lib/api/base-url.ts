const rawBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

const normalizeBaseUrl = () => {
  const trimmed = rawBaseUrl.replace(/\/+$/, "");

  // Force same-origin API calls in the browser to keep auth cookie behavior stable.
  if (typeof window !== "undefined" && /^https?:\/\//i.test(trimmed)) {
    try {
      const configured = new URL(trimmed);
      const current = new URL(window.location.origin);

      if (configured.origin !== current.origin) {
        return "/api";
      }
    } catch {
      return "/api";
    }
  }

  return trimmed;
};

export const apiBaseUrl = normalizeBaseUrl();

export const buildApiUrl = (path: string) => {
  if (!path) {
    return apiBaseUrl;
  }

  return path.startsWith("/") ? `${apiBaseUrl}${path}` : `${apiBaseUrl}/${path}`;
};
