import test from 'node:test';
import assert from 'node:assert/strict';
import { isAllowedFile } from './attachmentController.js';

test('accepts files whose signature matches an allowed MIME type', () => {
  assert.equal(isAllowedFile({ mimetype: 'application/pdf', buffer: Buffer.from('%PDF-1.7') }), true);
  assert.equal(isAllowedFile({ mimetype: 'image/png', buffer: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]) }), true);
  assert.equal(isAllowedFile({ mimetype: 'image/jpeg', buffer: Buffer.from([0xff, 0xd8, 0xff]) }), true);
});

test('rejects unsupported types and MIME/signature mismatches', () => {
  assert.equal(isAllowedFile({ mimetype: 'text/html', buffer: Buffer.from('<script>') }), false);
  assert.equal(isAllowedFile({ mimetype: 'image/png', buffer: Buffer.from('<script>') }), false);
});
