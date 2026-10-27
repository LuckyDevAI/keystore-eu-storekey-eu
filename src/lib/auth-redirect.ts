const PUBLIC_ORIGIN = "https://storekey.eu";

/** Email auth links always land on the public domain, except local development. */
export const authRedirectUrl = (path = "/"): string => {
  const host = typeof window !== "undefined" ? window.location.hostname : "";
  const isLocal = host === "localhost" || host === "127.0.0.1";
  const origin = isLocal ? window.location.origin : PUBLIC_ORIGIN;
  return `${origin}${path}`;
};
