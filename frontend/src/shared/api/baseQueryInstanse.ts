import ky from "ky";
import { API_BASE_URL } from "@/shared/config/api";
import { getStoredJwt } from "@/shared/lib/session/userSession";

const REQUEST_TIMEOUT_MS = 60_000;

const parseJson = (text: string) => JSON.parse(text) as unknown;

export const publicApi = ky.create({
  prefixUrl: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  parseJson,
});

export const authApi = ky.create({
  prefixUrl: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  hooks: {
    beforeRequest: [
      (request) => {
        const token = getStoredJwt();
        if (token) request.headers.set("Authorization", `Bearer ${token}`);
      },
    ],
  },
  parseJson,
});
