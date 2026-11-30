import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APP_ROUTES,
  isExternalHref,
  matchRoute,
  normalizeHash,
  normalizePathname,
  resolveNavigationAction,
} from '../src/router/routes.ts';

test('normalizePathname normalizes slashes, strips query strings and hashes', () => {
  assert.equal(normalizePathname(''), '/');
  assert.equal(normalizePathname('/'), '/');
  assert.equal(normalizePathname('/world/'), '/world');
  assert.equal(normalizePathname('///business///?ref=home#top'), '/business');
  assert.equal(normalizePathname('admin'), '/admin');
});

test('normalizeHash standardizes anchor fragments cleanly', () => {
  assert.equal(normalizeHash(undefined), '');
  assert.equal(normalizeHash(''), '');
  assert.equal(normalizeHash('#'), '');
  assert.equal(normalizeHash('systems'), '#systems');
  assert.equal(normalizeHash('##systems'), '#systems');
});

test('isExternalHref identifies cross-origin and protocol links safely', () => {
  assert.equal(isExternalHref('https://rezvok.com'), true);
  assert.equal(isExternalHref('http://example.com'), true);
  assert.equal(isExternalHref('mailto:support@rezvok.com'), true);
  assert.equal(isExternalHref('tel:+15551234567'), true);
  assert.equal(isExternalHref('/world'), false);
  assert.equal(isExternalHref('#systems'), false);
});

test('matchRoute resolves official Rezvok entry routes and returns null for unknown routes', () => {
  assert.equal(APP_ROUTES.length, 4);
  assert.equal(matchRoute('/')?.path, '/');
  assert.equal(matchRoute('/world')?.path, '/world');
  assert.equal(matchRoute('/business/')?.path, '/business');
  assert.equal(matchRoute('/admin?tab=1')?.path, '/admin');
  assert.equal(matchRoute('/nonexistent'), null);
});

test('resolveNavigationAction prevents duplicate history entries on active route or active hash', () => {
  const sameRoute = resolveNavigationAction({ pathname: '/world', hash: '' }, '/world/');
  assert.deepEqual(sameRoute, { kind: 'noop', pathname: '/world', hash: '' });

  const sameHash = resolveNavigationAction({ pathname: '/', hash: '#systems' }, '#systems');
  assert.deepEqual(sameHash, { kind: 'noop', pathname: '/', hash: '#systems' });
});

test('resolveNavigationAction returns push, replace, hash, and external actions accurately', () => {
  const pushRoute = resolveNavigationAction({ pathname: '/', hash: '' }, '/business');
  assert.deepEqual(pushRoute, {
    kind: 'push',
    pathname: '/business',
    hash: '',
    url: '/business',
  });

  const replaceRoute = resolveNavigationAction({ pathname: '/world', hash: '' }, '/admin', {
    replace: true,
  });
  assert.deepEqual(replaceRoute, {
    kind: 'replace',
    pathname: '/admin',
    hash: '',
    url: '/admin',
  });

  const hashJump = resolveNavigationAction({ pathname: '/', hash: '' }, '#systems');
  assert.deepEqual(hashJump, {
    kind: 'push',
    pathname: '/',
    hash: '#systems',
    url: '/#systems',
  });

  const external = resolveNavigationAction({ pathname: '/', hash: '' }, 'https://rezvok.com');
  assert.deepEqual(external, {
    kind: 'external',
    href: 'https://rezvok.com',
  });
});
