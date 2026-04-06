/** Тело POST /basic_query (сервер дополняет customer_name / customer_story из БД). */
export interface IBasicQueryRequest {
  query: string;
  top_k: number;
}

export interface IBasicQueryScoreBreakdown {
  dense_retrieval_score: number;
  tfidf_x_dense_score: number;
  customer_name_similarity_score: number;
  recent_buys_mean_similarity_score: number;
}

export interface IBasicQueryResultItem {
  nm_id: number;
  score: number;
  name: string;
  score_breakdown: IBasicQueryScoreBreakdown;
}

export interface IBasicQueryResponse {
  status: string;
  results: IBasicQueryResultItem[];
  /** Подсказка исправленного запроса с бэкенда (если есть). */
  fixed_query?: string;
}
