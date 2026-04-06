import type { ProductType } from "@/entities/product/model/types";

export interface ICategory {
  id: string;
  name: string;
  parentId: string | null;
  type: ProductType;
  icon?: string;
  productCount: number;
  children?: ICategory[];
}

export interface ICategoryTree {
  goods: ICategory[];
  works: ICategory[];
  services: ICategory[];
}
