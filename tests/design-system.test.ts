import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getContextTheme,
  resolveContextIdFromPath,
  REZVOK_CONTEXT_THEMES,
} from '../src/design-system/contexts.ts';
import { cn, REZVOK_BREAKPOINTS } from '../src/design-system/tokens.ts';

test('cn filters falsy tokens and joins active class names cleanly', () => {
  assert.equal(cn('px-4', false, null, undefined, 'py-2', ''), 'px-4 py-2');
});

test('resolveContextIdFromPath maps each Rezvok surface to its dedicated visual context', () => {
  assert.equal(resolveContextIdFromPath('/'), 'official');
  assert.equal(resolveContextIdFromPath('/world'), 'world');
  assert.equal(resolveContextIdFromPath('/business'), 'business');
  assert.equal(resolveContextIdFromPath('/admin'), 'admin');
  assert.equal(resolveContextIdFromPath('/unknown'), 'official');
});

test('all four Rezvok contexts maintain distinct visual identities', () => {
  const themes = Object.values(REZVOK_CONTEXT_THEMES);
  assert.equal(themes.length, 4);

  const uniqueStageSurfaces = new Set(themes.map((t) => t.stageSurfaceClass));
  const uniqueAccents = new Set(themes.map((t) => t.accentClass));

  assert.equal(uniqueStageSurfaces.size, 4);
  assert.equal(uniqueAccents.size, 4);

  assert.equal(getContextTheme('world').isDarkSurface, true);
  assert.equal(getContextTheme('business').isDarkSurface, false);
  assert.equal(getContextTheme('admin').isDarkSurface, false);
  assert.notEqual(
    getContextTheme('business').accentClass,
    getContextTheme('admin').accentClass,
  );
});

test('design system breakpoints include standard desktop and mobile verification widths', () => {
  assert.equal(REZVOK_BREAKPOINTS.mobile, 390);
  assert.equal(REZVOK_BREAKPOINTS.desktopBaseline, 1440);
});
