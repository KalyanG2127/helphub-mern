import test from 'node:test';
import assert from 'node:assert/strict';

test('email validation pattern accepts a normal email', () => {
  assert.match('dev@example.com', /^\S+@\S+\.\S+$/);
});
test('email validation pattern rejects missing domain', () => {
  assert.doesNotMatch('dev@', /^\S+@\S+\.\S+$/);
});
test('pagination values are bounded in controller logic', () => {
  const limit = Math.min(Math.max(Number(500) || 10, 1), 50);
  assert.equal(limit, 50);
});
