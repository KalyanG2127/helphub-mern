import test from 'node:test';
import assert from 'node:assert/strict';
import { updateResolutionMetadata } from './ticketResolution.js';

test('records the staff member and timestamp when a ticket is resolved', () => {
  const resolvedAt = new Date('2026-03-10T12:00:00Z');
  const ticket = { resolvedBy: null, resolvedAt: null };
  updateResolutionMetadata(ticket, 'In Progress', 'Resolved', 'agent-id', resolvedAt);
  assert.equal(ticket.resolvedBy, 'agent-id');
  assert.equal(ticket.resolvedAt, resolvedAt);
});

test('clears resolver attribution when a resolved ticket is reopened', () => {
  const ticket = { resolvedBy: 'agent-id', resolvedAt: new Date() };
  updateResolutionMetadata(ticket, 'Resolved', 'Open', 'other-agent');
  assert.equal(ticket.resolvedBy, null);
  assert.equal(ticket.resolvedAt, null);
});

test('preserves resolver attribution when a resolved ticket is closed', () => {
  const resolvedAt = new Date();
  const ticket = { resolvedBy: 'agent-id', resolvedAt };
  updateResolutionMetadata(ticket, 'Resolved', 'Closed', 'other-agent');
  assert.equal(ticket.resolvedBy, 'agent-id');
  assert.equal(ticket.resolvedAt, resolvedAt);
});

test('clears resolver attribution when a closed ticket is reopened', () => {
  const ticket = { resolvedBy: 'agent-id', resolvedAt: new Date() };
  updateResolutionMetadata(ticket, 'Closed', 'In Progress', 'other-agent');
  assert.equal(ticket.resolvedBy, null);
  assert.equal(ticket.resolvedAt, null);
});
