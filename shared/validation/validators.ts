import { MarketplaceCategory, StoreOwnershipType } from '../domain/entities.ts';

/**
 * Lightweight, zero-dependency validation contracts for Phase 0.2.
 * Designed so Phase 1+ Zod schemas can implement the same Validator<T> contract
 * without breaking frontend or backend consumers.
 */

export interface ValidationIssue {
  readonly field: string;
  readonly message: string;
}

export type ValidationResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly issues: readonly ValidationIssue[] };

export interface SchemaValidator<T> {
  readonly name: string;
  parse(input: unknown): ValidationResult<T>;
}

const BUSINESS_ACCESS_CODE_PATTERN = /^RZV-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_CURRENCY_PATTERN = /^[A-Z]{3}$/;

export function validateBusinessAccessCode(input: unknown): ValidationResult<string> {
  if (typeof input !== 'string') {
    return {
      ok: false,
      issues: [{ field: 'businessAccessCode', message: 'Business Access Code must be a string.' }],
    };
  }

  const normalized = input.trim().toUpperCase();
  if (!BUSINESS_ACCESS_CODE_PATTERN.test(normalized)) {
    return {
      ok: false,
      issues: [
        {
          field: 'businessAccessCode',
          message: 'Business Access Code must match format RZV-XXXX-XXXX (uppercase alphanumeric).',
        },
      ],
    };
  }

  return { ok: true, data: normalized };
}

export interface CreateStoreInput {
  readonly name: string;
  readonly slug: string;
  readonly ownershipType: StoreOwnershipType;
  readonly category: MarketplaceCategory;
}

export const createStoreValidator: SchemaValidator<CreateStoreInput> = {
  name: 'CreateStoreInput',
  parse(input: unknown): ValidationResult<CreateStoreInput> {
    if (typeof input !== 'object' || input === null) {
      return {
        ok: false,
        issues: [{ field: 'root', message: 'Store payload must be an object.' }],
      };
    }

    const record = input as Record<string, unknown>;
    const issues: ValidationIssue[] = [];

    const name = typeof record.name === 'string' ? record.name.trim() : '';
    if (name.length < 2 || name.length > 80) {
      issues.push({ field: 'name', message: 'Store name must be between 2 and 80 characters.' });
    }

    const slug = typeof record.slug === 'string' ? record.slug.trim().toLowerCase() : '';
    if (!SLUG_PATTERN.test(slug) || slug.length < 2 || slug.length > 64) {
      issues.push({ field: 'slug', message: 'Store slug must be lowercase alphanumeric kebab-case.' });
    }

    const ownershipType = record.ownershipType;
    if (
      ownershipType !== StoreOwnershipType.PlatformOwned &&
      ownershipType !== StoreOwnershipType.ThirdPartyMerchant
    ) {
      issues.push({ field: 'ownershipType', message: 'Invalid store ownership type.' });
    }

    const category = record.category;
    if (category !== MarketplaceCategory.Electronics) {
      issues.push({
        field: 'category',
        message: 'Initial marketplace category is restricted to electronics.',
      });
    }

    if (issues.length > 0) {
      return { ok: false, issues };
    }

    return {
      ok: true,
      data: {
        name,
        slug,
        ownershipType: ownershipType as StoreOwnershipType,
        category: category as MarketplaceCategory,
      },
    };
  },
};

export interface ProductPricingInput {
  readonly priceMinorUnits: number;
  readonly currencyCode: string;
  readonly stockQuantity: number;
}

export const productPricingValidator: SchemaValidator<ProductPricingInput> = {
  name: 'ProductPricingInput',
  parse(input: unknown): ValidationResult<ProductPricingInput> {
    if (typeof input !== 'object' || input === null) {
      return {
        ok: false,
        issues: [{ field: 'root', message: 'Product pricing payload must be an object.' }],
      };
    }

    const record = input as Record<string, unknown>;
    const issues: ValidationIssue[] = [];

    const priceMinorUnits = record.priceMinorUnits;
    if (
      typeof priceMinorUnits !== 'number' ||
      !Number.isInteger(priceMinorUnits) ||
      priceMinorUnits <= 0
    ) {
      issues.push({
        field: 'priceMinorUnits',
        message: 'Price must be a positive integer in minor currency units.',
      });
    }

    const currencyCode =
      typeof record.currencyCode === 'string' ? record.currencyCode.trim().toUpperCase() : '';
    if (!ISO_CURRENCY_PATTERN.test(currencyCode)) {
      issues.push({
        field: 'currencyCode',
        message: 'Currency code must be a 3-letter ISO-4217 uppercase code.',
      });
    }

    const stockQuantity = record.stockQuantity;
    if (
      typeof stockQuantity !== 'number' ||
      !Number.isInteger(stockQuantity) ||
      stockQuantity < 0
    ) {
      issues.push({
        field: 'stockQuantity',
        message: 'Stock quantity must be a non-negative integer.',
      });
    }

    if (issues.length > 0) {
      return { ok: false, issues };
    }

    return {
      ok: true,
      data: {
        priceMinorUnits: priceMinorUnits as number,
        currencyCode,
        stockQuantity: stockQuantity as number,
      },
    };
  },
};
