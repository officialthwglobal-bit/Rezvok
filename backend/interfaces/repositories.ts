import type {
  OrderRecord,
  ProductRecord,
  StoreRecord,
  UserRole,
} from '../../shared/domain/entities.ts';

/**
 * Server-side service and repository boundaries for Rezvok's future
 * Cloudflare Workers + Hono + Drizzle (D1) + R2 backend.
 *
 * Phase 0.2 defines interfaces only—no fake in-memory production stores.
 */

export interface AuthSessionContext {
  readonly userId: string;
  readonly role: UserRole;
  readonly merchantId: string | null;
}

export interface AuthorizationService {
  requireRole(session: AuthSessionContext | null, allowedRoles: readonly UserRole[]): void;
  verifyBusinessAccessCode(code: string): Promise<{ readonly merchantId: string } | null>;
}

export interface StoreRepository {
  findById(storeId: string): Promise<StoreRecord | null>;
  findBySlug(slug: string): Promise<StoreRecord | null>;
  listActiveByFloor(floorId: string): Promise<readonly StoreRecord[]>;
}

export interface ProductRepository {
  findById(productId: string): Promise<ProductRecord | null>;
  listPublishedByStore(storeId: string): Promise<readonly ProductRecord[]>;
}

export interface OrderRepository {
  findById(orderId: string): Promise<OrderRecord | null>;
  listByStore(storeId: string): Promise<readonly OrderRecord[]>;
}

export interface AssetStorageService {
  buildPublicAssetKey(scope: 'mall' | 'store' | 'product', ownerId: string, filename: string): string;
  deleteAsset(key: string): Promise<void>;
}
