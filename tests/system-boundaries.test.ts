import test from 'node:test';
import assert from 'node:assert/strict';
import { SystemSurface } from '../shared/domain/entities.ts';
import { resolveFrontendConfig } from '../src/config/env.ts';
import { getSystemBoundary, REZVOK_SYSTEM_BOUNDARIES } from '../src/systems/registry.ts';

test('REZVOK_SYSTEM_BOUNDARIES registers all three independent Rezvok surfaces', () => {
  assert.equal(REZVOK_SYSTEM_BOUNDARIES.length, 3);
  assert.equal(getSystemBoundary(SystemSurface.World).routeBase, '/world');
  assert.equal(getSystemBoundary(SystemSurface.BusinessPortal).routeBase, '/business');
  assert.equal(getSystemBoundary(SystemSurface.AdminControlCenter).routeBase, '/admin');
});

test('resolveFrontendConfig sanitizes API URLs and defaults safely', () => {
  const unconfigured = resolveFrontendConfig({});
  assert.equal(unconfigured.appName, 'Rezvok Shopping Mall');
  assert.equal(unconfigured.officialDomain, 'https://rezvok.com');
  assert.equal(unconfigured.apiBaseUrl, null);
  assert.equal(unconfigured.runtimeEnv, 'development');

  const invalidProtocol = resolveFrontendConfig({
    VITE_REZVOK_API_BASE_URL: 'javascript:alert(1)',
    VITE_REZVOK_ENV: 'invalid',
  });
  assert.equal(invalidProtocol.apiBaseUrl, null);
  assert.equal(invalidProtocol.runtimeEnv, 'development');

  const valid = resolveFrontendConfig({
    VITE_REZVOK_API_BASE_URL: 'https://api.rezvok.com/',
    VITE_REZVOK_ENV: 'production',
  });
  assert.equal(valid.apiBaseUrl, 'https://api.rezvok.com');
  assert.equal(valid.runtimeEnv, 'production');
});
