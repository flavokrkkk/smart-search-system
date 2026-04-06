export type { ISearchHistoryItem } from "./model/types";
export type {
  IBasicQueryRequest,
  IBasicQueryResponse,
  IBasicQueryResultItem,
  IBasicQueryScoreBreakdown,
} from "./model/apiTypes";
export { getSearchHistory, addSearchHistoryItem, clearSearchHistory } from "./api/mock";
export { postBasicQuery, SearchApiError } from "./api/searchHistoryService";
export {
  addNotInterestedNmId,
  getNotInterestedNmIds,
  getNotInterestedNmIdsHeader,
} from "@/shared/lib/session/notInterestedNmIds";
export { fetchSemanticSearch } from "./api/semanticSearch";
export { useBasicSearchQuery } from "./hooks/useBasicSearchQuery";
