import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePagination } from '../utils/helpers.js';

test('cap page sizes before calculating offsets', () => {
  assert.deepEqual(parsePagination({page:'3', limit:'200'}), {page:3, limit:100, skip:200});
  assert.deepEqual(parsePagination({page:'-2'}), {page:1, limit:24, skip:0});
});
