/**
 * Три оси релевантности в рамках одной выдачи: «зажжена», если у товара
 * максимум по этой метрике среди всех результатов на странице (возможны ничьи).
 */
export interface ISemanticMatchStars {
  matchesQuery: boolean;
  matchesRecent: boolean;
  matchesOrganization: boolean;
}

export interface IProduct {
  id: string;
  /** Для карточек из семантического поиска (nm_id с бэкенда). */
  nmId?: number;
  name: string;
  description: string;
  price: number;
  unit: string;
  categoryId: string;
  categoryPath: string[];
  supplierId: string;
  supplierName: string;
  imageUrl: string;
  views: number;
  offersCount: number;
  inStock: boolean;
  sku: string;
  createdAt: string;
  /** Семантический поиск: три звезды без числового итогового скора. */
  semanticMatchStars?: ISemanticMatchStars;
}

export type ProductType = "goods" | "works" | "services";

export interface IProductFilters {
  query: string;
  type: ProductType | null;
  categoryId: string | null;
  priceMin: number | null;
  priceMax: number | null;
  supplierId: string | null;
  inStock: boolean | null;
  sortBy: "price_asc" | "price_desc" | "offers_asc" | "offers_desc" | "relevance" | "views";
}

export interface ISearchSuggestion {
  id: string;
  text: string;
  type: "product" | "category" | "correction";
  highlight?: string;
}

export interface ISearchResult {
  products: IProduct[];
  totalCount: number;
  correctedQuery?: string;
  suggestions: ISearchSuggestion[];
  appliedFilters: Partial<IProductFilters>;
}
