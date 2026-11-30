import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DataOrigin,
  MarketplaceCategory,
  StoreOwnershipType,
} from '../shared/domain/entities.ts';
import {
  createStoreValidator,
  productPricingValidator,
  validateBusinessAccessCode,
} from '../shared/validation/validators.ts';

test('validateBusinessAccessCode accepts valid RZV-XXXX-XXXX codes and normalizes casing', () => {
  const result = validateBusinessAccessCode('  rzv-ab12-90cd  ');
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.data, 'RZV-AB12-90CD');
  }
});

test('validateBusinessAccessCode rejects malformed or non-string codes', () => {
  const malformed = validateBusinessAccessCode('INVALID-123');
  assert.equal(malformed.ok, false);

  const nonString = validateBusinessAccessCode(12345);
  assert.equal(nonString.ok, false);
});

test('createStoreValidator enforces electronics category and valid store fields', () => {
  const valid = createStoreValidator.parse({
    name: 'Rezvok Flagship Audio',
    slug: 'rezvok-flagship-audio',
    ownershipType: StoreOwnershipType.PlatformOwned,
    category: MarketplaceCategory.Electronics,
  });
  assert.equal(valid.ok, true);

  const invalid = createStoreValidator.parse({
    name: 'X',
    slug: 'Bad Slug!',
    ownershipType: 'unknown',
    category: 'apparel',
  });
  assert.equal(invalid.ok, false);
  if (!invalid.ok) {
    assert.equal(invalid.issues.length, 4);
  }
});

test('productPricingValidator validates positive minor-unit pricing, ISO currency, and stock', () => {
  const valid = productPricingValidator.parse({
    priceMinorUnits: 49900,
    currencyCode: 'usd',
    stockQuantity: 0,
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.currencyCode, 'USD');
  }

  const invalid = productPricingValidator.parse({
    priceMinorUnits: -10,
    currencyCode: 'US',
    stockQuantity: -1,
  });
  assert.equal(invalid.ok, false);
  if (!invalid.ok) {
    assert.equal(invalid.issues.length, 3);
  }
});

test('DataOrigin explicitly distinguishes production and test records', () => {
  assert.notEqual(DataOrigin.Production, DataOrigin.Test);
  assert.equal(DataOrigin.Production, 'production');
  assert.equal(DataOrigin.Test, 'test');
});
