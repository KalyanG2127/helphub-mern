import test from 'node:test';
import assert from 'node:assert/strict';
import { canAccess, canDelete } from './ticketController.js';

test('ticket owner can access a ticket with a populated creator', () => {
  const ticket = { createdBy: { _id: 'owner-id' } };
  const user = { _id: 'owner-id', role: 'user' };

  assert.equal(canAccess(ticket, user), true);
});

test('another regular user cannot access the ticket', () => {
  const ticket = { createdBy: { _id: 'owner-id' } };
  const user = { _id: 'other-id', role: 'user' };

  assert.equal(canAccess(ticket, user), false);
});

test('staff can access tickets they do not own', () => {
  const ticket = { createdBy: { _id: 'owner-id' } };
  const user = { _id: 'agent-id', role: 'agent' };

  assert.equal(canAccess(ticket, user), true);
});

test('ticket owners and admins can delete tickets, but agents cannot delete other tickets', () => {
  const ticket = { createdBy: { _id: 'owner-id' } };

  assert.equal(canDelete(ticket, { _id: 'owner-id', role: 'user' }), true);
  assert.equal(canDelete(ticket, { _id: 'admin-id', role: 'admin' }), true);
  assert.equal(canDelete(ticket, { _id: 'agent-id', role: 'agent' }), false);
});
