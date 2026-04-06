import type { ISearchHistoryItem } from "../model/types";

const STORAGE_KEY = "search_history";
const MAX_ITEMS = 10;

export const getSearchHistory = (): ISearchHistoryItem[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ISearchHistoryItem[]) : [];
  } catch {
    return [];
  }
};

export const addSearchHistoryItem = (query: string, resultsCount: number): void => {
  const history = getSearchHistory();
  const existing = history.findIndex((h) => h.query.toLowerCase() === query.toLowerCase());

  if (existing !== -1) {
    history.splice(existing, 1);
  }

  const newItem: ISearchHistoryItem = {
    id: `sh-${Date.now()}`,
    query,
    timestamp: Date.now(),
    resultsCount,
  };

  history.unshift(newItem);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(0, MAX_ITEMS)));
};

export const clearSearchHistory = (): void => {
  localStorage.removeItem(STORAGE_KEY);
};
