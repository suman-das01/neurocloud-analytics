import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesDomain } from '../utils/helpers.js';

test('match whole subdomains only', () => {
  assert.ok(matchesDomain('shop.example.org', 'example.org'));
  assert.ok(!matchesDomain('fakeexample.org', 'example.org'));
  assert.ok(!matchesDomain('example.org.net', 'example.org'));
});
