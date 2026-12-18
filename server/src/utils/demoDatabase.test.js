import test from 'node:test';
import assert from 'node:assert/strict';
import { assertDemoDatabaseUri } from './demoDatabase.js';

test('demo seed accepts only the dedicated helphub_demo database', () => {
  const uri = 'mongodb://127.0.0.1:27017/helphub_demo';
  assert.equal(assertDemoDatabaseUri(uri), uri);
});

test('demo seed rejects missing, malformed, remote, and non-demo database URIs', () => {
  assert.throws(() => assertDemoDatabaseUri(''), /DEMO_MONGODB_URI is required/);
  assert.throws(() => assertDemoDatabaseUri('not a URI'), /valid MongoDB connection string/);
  assert.throws(() => assertDemoDatabaseUri('mongodb://127.0.0.1:27017/helphub'), /restricted to the helphub_demo database/);
  assert.throws(() => assertDemoDatabaseUri('mongodb+srv://cluster.example/helphub_demo'), /restricted to a local MongoDB server/);
});
