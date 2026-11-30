import test from 'node:test';
import assert from 'node:assert/strict';
import { API_ENDPOINTS } from '../shared/contracts/api.ts';
import { createRezvokApiClient } from '../src/services/apiClient.ts';
import { inspectWorkerBindings } from '../backend/bindings.ts';

test('createRezvokApiClient reports unconfigured and never fabricates data when API URL is null', async () => {
  const client = createRezvokApiClient(null);
  assert.equal(client.isConfigured, false);

  const response = await client.request(API_ENDPOINTS.health);
  assert.equal(response.ok, false);
  if (!response.ok) {
    assert.equal(response.error.code, 'SERVICE_UNCONFIGURED');
  }
});

test('inspectWorkerBindings honestly reports unconfigured Cloudflare bindings when empty', () => {
  const status = inspectWorkerBindings({});
  assert.equal(status.d1Configured, false);
  assert.equal(status.r2Configured, false);
  assert.equal(status.authSecretConfigured, false);
  assert.equal(status.allCoreBindingsReady, false);
});
