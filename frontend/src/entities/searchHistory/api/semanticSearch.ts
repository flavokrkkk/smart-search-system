import type {
  IProduct,
  IProductFilters,
  ISearchResult,
  ISemanticMatchStars,
} from "@/entities/product/model/types";
import type { IBasicQueryResultItem } from "../model/apiTypes";
import { postBasicQuery, SearchApiError } from "./searchHistoryService";
import { getStoredInn } from "@/shared/lib/session/userSession";

const DEFAULT_TOP_K = 20;

function nmIdToProductId(nmId: number): string {
  return `nm-${nmId}`;
}

function maxWinnerIndices(values: number[]): number[] {
  if (values.length === 0) return [];
  const m = Math.max(...values);
  return values
    .map((v, i) => (Math.abs(v - m) < 1e-12 ? i : -1))
    .filter((i) => i >= 0);
}

/** Лидеры по странице выдачи: три оси без итогового скора. */
function buildSemanticMatchStarsMap(results: IBasicQueryResultItem[]): Map<number, ISemanticMatchStars> {
  const byNm = new Map<number, ISemanticMatchStars>();
  if (results.length === 0) return byNm;

  const blend = results.map(
    (r) => r.score_breakdown.dense_retrieval_score + r.score_breakdown.tfidf_x_dense_score,
  );
  const recent = results.map((r) => r.score_breakdown.recent_buys_mean_similarity_score);
  const org = results.map((r) => r.score_breakdown.customer_name_similarity_score);

  const queryWinners = new Set(maxWinnerIndices(blend));
  const recentWinners = new Set(maxWinnerIndices(recent));
  const orgWinners = new Set(maxWinnerIndices(org));

  for (let i = 0; i < results.length; i++) {
    const nm = results[i].nm_id;
    byNm.set(nm, {
      matchesQuery: queryWinners.has(i),
      matchesRecent: recentWinners.has(i),
      matchesOrganization: orgWinners.has(i),
    });
  }

  return byNm;
}

function mapResultItemToProduct(
  item: IBasicQueryResultItem,
  stars: ISemanticMatchStars | undefined,
): IProduct {
  const title = item.name?.trim() || `Товар ${item.nm_id}`;

  return {
    id: nmIdToProductId(item.nm_id),
    nmId: item.nm_id,
    name: title,
    description: "Результат семантического поиска по вашему запросу.",
    price: 0,
    unit: "поиск",
    categoryId: "semantic",
    categoryPath: ["Результаты поиска"],
    supplierId: "semantic",
    supplierName: "Семантический поиск",
    imageUrl: "",
    views: 0,
    offersCount: 0,
    inStock: true,
    sku: `NM-${item.nm_id}`,
    createdAt: new Date().toISOString().slice(0, 10),
    semanticMatchStars: stars,
  };
}

/**
 * Семантический поиск через бэкенд /basic_query (используется хуком и реэкспортом из product).
 * В запросе всегда есть заголовок `Not-Interested`: JSON-массив nm_id; если ничего не отмечено — `[]`.
 */
export async function fetchSemanticSearch(
  filters: Partial<IProductFilters>,
): Promise<ISearchResult> {
  const inn = getStoredInn();
  if (!inn) {
    throw new SearchApiError("Не указан ИНН", undefined, "Сохраните ИНН в настройках сессии");
  }

  const text = filters.query?.trim() ?? "";
  if (!text) {
    return {
      products: [],
      totalCount: 0,
      suggestions: [],
      appliedFilters: filters,
    };
  }

  const raw = await postBasicQuery(inn, {
    query: text,
    top_k: DEFAULT_TOP_K,
  });

  const starsMap = buildSemanticMatchStarsMap(raw.results);
  const products = raw.results.map((item) =>
    mapResultItemToProduct(item, starsMap.get(item.nm_id)),
  );

  const fixed = raw.fixed_query?.trim() ?? "";

  return {
    products,
    totalCount: products.length,
    suggestions: [],
    appliedFilters: filters,
    correctedQuery: fixed.length > 0 ? fixed : undefined,
  };
}
