export function getSlaState(ticket, now = Date.now()) {
  if (!ticket.dueDate) return { label: 'No due date', tone: 'neutral' };
  const due = new Date(ticket.dueDate).getTime();
  if (!Number.isFinite(due)) return { label: 'Invalid due date', tone: 'neutral' };

  if (['Resolved', 'Closed'].includes(ticket.status)) {
    if (!ticket.resolvedAt) return { label: 'Resolution not tracked', tone: 'neutral' };
    return new Date(ticket.resolvedAt).getTime() <= due
      ? { label: 'SLA met', tone: 'good' }
      : { label: 'SLA breached', tone: 'bad' };
  }
  if (due < now) return { label: 'Overdue', tone: 'bad' };
  if (due - now < 24 * 60 * 60 * 1000) return { label: 'Due soon', tone: 'warning' };
  return { label: 'On track', tone: 'good' };
}
