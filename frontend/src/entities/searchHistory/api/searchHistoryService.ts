import { HTTPError } from "ky";
import { authApi } from "@/shared/api/baseQueryInstanse";
import { getNotInterestedNmIdsHeader } from "@/shared/lib/session/notInterestedNmIds";
import type { IBasicQueryRequest, IBasicQueryResponse } from "../model/apiTypes";

export class SearchApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode?: number,
    public readonly details?: string,
  ) {
    super(message);
    this.name = "SearchApiError";
  }
}

/**
 * Семантический поиск через бэкенд (прокси к ML + обогащение из БД).
 * Требуются заголовки User-INN и при необходимости Authorization (см. userSession).
 */
export async function postBasicQuery(
  inn: string,
  body: IBasicQueryRequest,
): Promise<IBasicQueryResponse> {
  try {
    const headers: Record<string, string> = {
      "User-INN": inn,
      "Not-Interested": getNotInterestedNmIdsHeader(),
    };

    return await authApi
      .post("basic_query", {
        json: body,
        headers,
      })
      .json<IBasicQueryResponse>();
  } catch (err: unknown) {
    let message = "Ошибка поиска";
    let details: string | undefined;
    let statusCode: number | undefined;

    if (err instanceof HTTPError) {
      statusCode = err.response.status;
      try {
        const data = (await err.response.json()) as { error?: string; details?: string };
        if (data.error) message = data.error;
        if (data.details) details = data.details;
      } catch {
        try {
          details = await err.response.text();
        } catch {
          /* ignore */
        }
      }
    } else if (err instanceof Error) {
      details = err.message;
    }

    throw new SearchApiError(message, statusCode, details);
  }
}
