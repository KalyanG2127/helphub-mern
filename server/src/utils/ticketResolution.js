export function updateResolutionMetadata(ticket, previousStatus, nextStatus, actor, resolvedAt = new Date()) {
  if (nextStatus === 'Resolved' && previousStatus !== 'Resolved') {
    ticket.resolvedBy = actor;
    ticket.resolvedAt = resolvedAt;
  } else if (['Resolved', 'Closed'].includes(previousStatus) && ['Open', 'In Progress'].includes(nextStatus)) {
    ticket.resolvedBy = null;
    ticket.resolvedAt = null;
  }
}
