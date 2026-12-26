export type VariantKind = 'size' | 'color' | 'volume';

export const VARIANT_KIND_LABELS: Record<VariantKind, string> = {
  size: 'Talla',
  color: 'Color',
  volume: 'Volumen',
};

export interface Category {
  id: string;
  slug: string;
  name: string;
}

export interface Variant {
  id: string;
  kind: VariantKind;
  label: string;
  stock: number;
  colorHex?: string;
  priceDelta?: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number;
  category: Category;
  images: string[];
  variants: Variant[];
  stock: number;
  featured: boolean;
  createdAt: string;
}

export interface ProductPage {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export type ProductSort = 'relevance' | 'price-asc' | 'price-desc' | 'name-asc';

export const PRODUCT_SORT_LABELS: Record<ProductSort, string> = {
  relevance: 'Relevancia',
  'price-asc': 'Precio: menor a mayor',
  'price-desc': 'Precio: mayor a menor',
  'name-asc': 'Nombre (A-Z)',
};

export interface ProductQuery {
  search?: string;
  categorySlug?: string;
  sort?: ProductSort;
  page?: number;
  pageSize?: number;
}

export interface VariantRequest {
  id?: string;
  kind: VariantKind;
  label: string;
  stock: number;
  colorHex?: string;
  priceDelta?: number;
}

export interface ProductRequest {
  slug: string;
  name: string;
  description: string;
  price: number;
  categoryId: string;
  images: string[];
  variants: VariantRequest[];
  featured: boolean;
}

export interface ImageUploadResponse {
  fileId: string;
  url: string;
}

export interface CategoryRequest {
  slug: string;
  name: string;
}
