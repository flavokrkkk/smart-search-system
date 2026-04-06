export { ProductCard } from "./ui/ProductCard";
export { ProductCardSkeleton } from "./ui/ProductCardSkeleton";
export type {
  IProduct,
  IProductFilters,
  ISearchResult,
  ISearchSuggestion,
  ISemanticMatchStars,
  ProductType,
} from "./model/types";
export { SemanticMatchStars } from "./ui/SemanticMatchStars";
export { fetchProducts, fetchSearchSuggestions, fetchPopularProducts, fetchProductById } from "./api/mock";
export { fetchSearchProductsRemote } from "./api/remoteSearch";
export { SearchApiError } from "@/entities/searchHistory";
