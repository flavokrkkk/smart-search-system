import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { IProductFilters, ISearchResult } from "@/entities/product/model/types";
import {
  getNotInterestedNmIdsQueryKeyPart,
  NOT_INTERESTED_NM_IDS_CHANGED_EVENT,
  NOT_INTERESTED_NM_IDS_STORAGE_KEY,
} from "@/shared/lib/session/notInterestedNmIds";
import { getStoredInn } from "@/shared/lib/session/userSession";
import { fetchSemanticSearch } from "../api/semanticSearch";
import { SearchApiError } from "../api/searchHistoryService";

function useStoredInnSynced(): string | null {
  const [inn, setInn] = useState(() => getStoredInn());

  useEffect(() => {
    const sync = () => setInn(getStoredInn());
    const onStorage = (e: StorageEvent) => {
      if (e.key === "tender_user_inn") sync();
    };
    window.addEventListener("tender-inn-changed", sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("tender-inn-changed", sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return inn;
}

function useNotInterestedNmIdsQueryKeyPart(): string {
  const [part, setPart] = useState(getNotInterestedNmIdsQueryKeyPart);

  useEffect(() => {
    const sync = () => setPart(getNotInterestedNmIdsQueryKeyPart());
    window.addEventListener(NOT_INTERESTED_NM_IDS_CHANGED_EVENT, sync);
    const onStorage = (e: StorageEvent) => {
      if (e.key === NOT_INTERESTED_NM_IDS_STORAGE_KEY) sync();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(NOT_INTERESTED_NM_IDS_CHANGED_EVENT, sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return part;
}

/**
 * Запрос семантического поиска через TanStack Query (бэкенд /basic_query).
 */
export function useBasicSearchQuery(filters: Partial<IProductFilters>) {
  const inn = useStoredInnSynced();
  const notInterestedKey = useNotInterestedNmIdsQueryKeyPart();
  const q = filters.query?.trim() ?? "";

  return useQuery<ISearchResult, SearchApiError>({
    queryKey: ["searchHistory", "basicQuery", q, inn ?? "", notInterestedKey],
    queryFn: () => fetchSemanticSearch(filters),
    enabled: q.length > 0 && Boolean(inn),
    staleTime: 60_000,
  });
}
