import { AuthResponse, User } from '../models/auth.model';
import { Category, Product, ProductPage } from '../models/catalog.model';

export const ADMIN_USER: User = {
  id: 'u1',
  email: 'ana@boutiqueana.com.pe',
  fullName: 'Ana Pérez',
  role: 'ADMIN',
  createdAt: '2026-01-01T00:00:00Z',
};

export function authResponse(suffix = '1', user: User = ADMIN_USER): AuthResponse {
  return {
    tokenType: 'Bearer',
    accessToken: `access-${suffix}`,
    accessTokenExpiresAt: '2099-01-01T00:00:00Z',
    refreshToken: `refresh-${suffix}`,
    user,
  };
}

export const CATEGORY: Category = { id: 'c1', slug: 'colonias', name: 'Colonias' };

export function product(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p1',
    slug: 'colonia-fresca',
    name: 'Colonia fresca',
    description: 'Aroma cítrico',
    price: 89.9,
    category: CATEGORY,
    images: ['/images/products/colonia-fresca-1.svg'],
    variants: [],
    stock: 10,
    featured: false,
    createdAt: '2026-03-01T10:00:00Z',
    ...overrides,
  };
}

export function productPage(items: Product[], total = items.length): ProductPage {
  return { items, total, page: 1, pageSize: 10, totalPages: Math.max(1, Math.ceil(total / 10)) };
}
