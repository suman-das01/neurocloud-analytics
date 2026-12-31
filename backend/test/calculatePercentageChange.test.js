import test from 'node:test';
import assert from 'node:assert/strict';
import { calculatePercentageChange } from '../utils/helpers.js';

test('cover zero baseline and rounded declines', () => {
  assert.equal(calculatePercentageChange(0, 0), 0);
  assert.equal(calculatePercentageChange(5, 0), 100);
  assert.equal(calculatePercentageChange(2, 3), -33.33);
});
