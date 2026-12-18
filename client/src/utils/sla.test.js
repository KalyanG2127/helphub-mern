import test from 'node:test';
import assert from 'node:assert/strict';
import { getSlaState } from './sla.js';

const now = Date.parse('2026-12-17T12:00:00Z');

test('marks open tickets overdue or due soon based on their deadline', () => {
  assert.deepEqual(getSlaState({ status: 'Open', dueDate: '2026-12-17T11:00:00Z' }, now), { label: 'Overdue', tone: 'bad' });
  assert.deepEqual(getSlaState({ status: 'In Progress', dueDate: '2026-12-17T20:00:00Z' }, now), { label: 'Due soon', tone: 'warning' });
});

test('reports whether resolved tickets met their SLA', () => {
  const ticket = { status: 'Resolved', dueDate: '2026-12-17T13:00:00Z', resolvedAt: '2026-12-17T12:30:00Z' };
  assert.deepEqual(getSlaState(ticket, now), { label: 'SLA met', tone: 'good' });
  assert.deepEqual(getSlaState({ ...ticket, resolvedAt: '2026-12-17T13:30:00Z' }, now), { label: 'SLA breached', tone: 'bad' });
});
