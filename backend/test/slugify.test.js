import test from 'node:test';
import assert from 'node:assert/strict';
import { slugify } from '../utils/helpers.js';

test('generate stable workspace slugs', () => {
  assert.equal(slugify('  Sales & Marketing! '), 'sales-marketing');
  assert.equal(slugify('...'), 'workspace');
});
