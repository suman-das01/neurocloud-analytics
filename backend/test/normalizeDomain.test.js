import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeDomain } from '../utils/helpers.js';

test('normalize website URLs and reject invalid domains', () => {
  assert.equal(normalizeDomain('https://WWW.Example.org:8080/path'), 'example.org');
  assert.throws(() => normalizeDomain('bad domain'), {statusCode: 400});
});
