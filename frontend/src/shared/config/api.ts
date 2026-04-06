const DEFAULT_API_BASE = "http://185.245.104.76:8080";

/** Базовый URL Go API (без завершающего слэша). */
export const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? DEFAULT_API_BASE;
