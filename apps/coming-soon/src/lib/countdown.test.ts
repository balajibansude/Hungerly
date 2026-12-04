import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getRemaining, LAUNCH_AT_MS } from './countdown.ts';

test('launch timestamp is 5 Dec 2026 00:00 IST', () => {
  assert.equal(new Date(LAUNCH_AT_MS).toISOString(), '2026-12-04T18:30:00.000Z');
});

test('splits remaining time into days, hours, minutes, seconds', () => {
  const now = LAUNCH_AT_MS - (2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000;
  assert.deepEqual(getRemaining(now), { days: 2, hours: 3, minutes: 4, seconds: 5, isLive: false });
});

test('reports live at and after zero', () => {
  assert.equal(getRemaining(LAUNCH_AT_MS).isLive, true);
  assert.equal(getRemaining(LAUNCH_AT_MS + 1000).isLive, true);
});
