/**
 * Canonical Rezvok Shopping Mall domain types shared across
 * Rezvok World, Rezvok Business Portal, Rezvok Admin Control Center,
 * and the future Cloudflare Workers backend.
 *
 * Runtime-neutral: must not import DOM, React, Node, or Cloudflare runtime APIs.
 */

export enum SystemSurface {
  World = 'world',
  BusinessPortal = 'business-portal',
  AdminControlCenter = 'admin',
}

export enum UserRole {
  Shopper = 'shopper',
  MerchantOwner = 'merchant_owner',
  MerchantStaff = 'merchant_staff',
  PlatformAdmin = 'platform_admin',
}

export enum StoreOwnershipType {
  PlatformOwned = 'platform_owned',
  ThirdPartyMerchant = 'third_party_merchant',
}

export enum MarketplaceCategory {
  Electronics = 'electronics',
}

export enum DataOrigin {
  Production = 'production',
  Test = 'test',
}

export interface MallFloor {
  readonly id: string;
  readonly levelNumber: number;
  readonly name: string;
  readonly origin: DataOrigin;
}

export interface MallZone {
  readonly id: string;
  readonly floorId: string;
  readonly code: string;
  readonly name: string;
  readonly category: MarketplaceCategory;
  readonly origin: DataOrigin;
}

export interface StoreRecord {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly ownershipType: StoreOwnershipType;
  readonly category: MarketplaceCategory;
  readonly floorId: string;
  readonly zoneId: string;
  readonly merchantId: string | null;
  readonly isActive: boolean;
  readonly origin: DataOrigin;
  readonly createdAtIso: string;
}

export interface ProductRecord {
  readonly id: string;
  readonly storeId: string;
  readonly sku: string;
  readonly title: string;
  readonly category: MarketplaceCategory;
  readonly priceMinorUnits: number;
  readonly currencyCode: string;
  readonly stockQuantity: number;
  readonly isPublished: boolean;
  readonly origin: DataOrigin;
  readonly updatedAtIso: string;
}

export interface OrderRecord {
  readonly id: string;
  readonly shopperId: string;
  readonly storeId: string;
  readonly totalMinorUnits: number;
  readonly currencyCode: string;
  readonly status: 'draft' | 'pending_payment' | 'paid' | 'fulfilled' | 'cancelled';
  readonly origin: DataOrigin;
  readonly createdAtIso: string;
}
