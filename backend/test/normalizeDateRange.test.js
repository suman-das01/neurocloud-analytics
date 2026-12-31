import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeDateRange } from '../utils/helpers.js';

test('check date fallback and malformed ranges', () => {
  const day = new Date('2026-01-01');
  assert.deepEqual(normalizeDateRange(undefined, undefined, day), {startDate:day, endDate:day});
  assert.throws(() => normalizeDateRange('invalid'), {statusCode:400});
});
