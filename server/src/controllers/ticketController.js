import Ticket from '../models/Ticket.js';
import Comment from '../models/Comment.js';
import TicketHistory from '../models/TicketHistory.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import AutomationRule from '../models/AutomationRule.js';
import { getAttachmentBucket } from '../utils/attachmentStorage.js';
import { updateResolutionMetadata } from '../utils/ticketResolution.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';

export const staff = (user) => ['agent', 'admin'].includes(user.role);
const recordHistory = (ticket, actor, action, from = '', to = '') =>
  TicketHistory.create({ ticket, actor, action, from, to });
const notifyUser = (recipient, actor, ticket, message) => {
  if (!recipient || recipient.toString() === actor.toString()) return null;
  return Notification.create({ recipient, actor, ticket, message });
};
const displayDate = value => value ? new Date(value).toISOString() : '';
export const canAccess = (ticket, user) => {
  const creatorId = ticket.createdBy?._id ?? ticket.createdBy;
  return staff(user) || creatorId?.toString() === user._id.toString();
};
export const canDelete = (ticket, user) => {
  const creatorId = ticket.createdBy?._id ?? ticket.createdBy;
  return user.role === 'admin' || creatorId?.toString() === user._id.toString();
};

export const listTickets = asyncHandler(async (req, res) => {
  const { status, priority, search, page = 1, limit = 10 } = req.query;
  const filter = staff(req.user) ? {} : { createdBy: req.user._id };
  if (status && status !== 'All') filter.status = status;
  if (priority && priority !== 'All') filter.priority = priority;
  if (search?.trim()) filter.$text = { $search: search.trim() };
  const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);
  const safePage = Math.max(Number(page) || 1, 1);
  const [tickets, total] = await Promise.all([
    Ticket.find(filter).populate('createdBy', 'name email').populate('assignedTo', 'name email')
      .sort({ updatedAt: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit),
    Ticket.countDocuments(filter)
  ]);
  res.json({ success: true, tickets, pagination: { total, page: safePage, pages: Math.ceil(total / safeLimit) } });
});
export const exportTickets = asyncHandler(async (req, res) => {
  const { status, priority, search } = req.query;
  const filter = staff(req.user) ? {} : { createdBy: req.user._id };
  if (status && status !== 'All') filter.status = status;
  if (priority && priority !== 'All') filter.priority = priority;
  if (search?.trim()) filter.$text = { $search: search.trim() };
  const exportLimit = 10000;
  const total = await Ticket.countDocuments(filter);
  if (total > exportLimit) throw httpError(413, `Export is limited to ${exportLimit} tickets; narrow your filters`);
  const tickets = await Ticket.find(filter).populate('createdBy', 'name').populate('assignedTo', 'name').sort({ updatedAt: -1 });
  const cell = value => {
    let text = String(value ?? '').replace(/[\r\n]+/g, ' ');
    if (/^[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const rows = [
    ['Ticket ID', 'Title', 'Requester', 'Assignee', 'Status', 'Priority', 'Due date', 'Created', 'Updated'],
    ...tickets.map(ticket => [
      ticket._id, ticket.title, ticket.createdBy?.name, ticket.assignedTo?.name,
      ticket.status, ticket.priority, ticket.dueDate?.toISOString(), ticket.createdAt.toISOString(), ticket.updatedAt.toISOString()
    ])
  ];
  res.type('text/csv').attachment('helphub-tickets.csv').send(rows.map(row => row.map(cell).join(',')).join('\r\n'));
});
export const createTicket = asyncHandler(async (req, res) => {
  const { title, description, category, priority, dueDate } = req.body;
  if (!title || !description) throw httpError(400, 'Title and description are required');
  const ticket = await Ticket.create({ title, description, category, priority, dueDate: dueDate || null, createdBy: req.user._id });
  await recordHistory(ticket._id, req.user._id, 'created');
  const rule = await AutomationRule.findOne({ category: ticket.category, enabled: true }).populate('assignedTo', 'name role');
  if (rule?.assignedTo && staff(rule.assignedTo)) {
    ticket.assignedTo = rule.assignedTo._id;
    await ticket.save();
    await Promise.all([
      recordHistory(ticket._id, req.user._id, 'automation_assigned', 'Unassigned', rule.assignedTo.name),
      notifyUser(rule.assignedTo._id, req.user._id, ticket._id, `A new ${ticket.category.toLowerCase()} ticket was automatically assigned to you.`)
    ].filter(Boolean));
  }
  await ticket.populate('assignedTo', 'name email');
  res.status(201).json({ success: true, ticket });
});
export const getTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.id).populate('createdBy', 'name email').populate('assignedTo', 'name email').populate('resolvedBy', 'name email');
  if (!ticket) throw httpError(404, 'Ticket not found');
  if (!canAccess(ticket, req.user)) throw httpError(403, 'You cannot view this ticket');
  const [comments, history] = await Promise.all([
    Comment.find({ ticket: ticket._id }).populate('author', 'name role').sort({ createdAt: 1 }),
    TicketHistory.find({ ticket: ticket._id }).populate('actor', 'name role').sort({ createdAt: 1 })
  ]);
  res.json({ success: true, ticket, comments, history });
});
export const updateTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) throw httpError(404, 'Ticket not found');
  if (!canAccess(ticket, req.user)) throw httpError(403, 'You cannot update this ticket');
  const allowed = staff(req.user)
    ? ['title','description','category','priority','status','assignedTo','dueDate']
    : ['title','description','category','priority'];
  const previous = {
    title: ticket.title,
    description: ticket.description,
    category: ticket.category,
    status: ticket.status,
    priority: ticket.priority,
    assignedTo: ticket.assignedTo?.toString() || '',
    dueDate: ticket.dueDate
  };
  if (staff(req.user) && req.body.assignedTo) {
    const assignee = await User.findById(req.body.assignedTo).select('name role');
    if (!assignee || !staff(assignee)) throw httpError(400, 'Tickets can only be assigned to an agent or admin');
  }
  for (const key of allowed) if (req.body[key] !== undefined) ticket[key] = req.body[key] || (key === 'assignedTo' || key === 'dueDate' ? null : req.body[key]);
  if (staff(req.user) && ticket.status === 'Closed' && !['Resolved', 'Closed'].includes(previous.status)) {
    throw httpError(400, 'Resolve the ticket before closing it');
  }
  if (staff(req.user) && req.body.status !== undefined) {
    updateResolutionMetadata(ticket, previous.status, ticket.status, req.user._id);
  }
  await ticket.save();
  const historyEntries = [];
  const changedActions = [];
  const updatedDetails = ['title', 'description', 'category'].filter(field => previous[field] !== ticket[field]);
  if (updatedDetails.length) {
    historyEntries.push(recordHistory(ticket._id, req.user._id, 'details_changed', '', updatedDetails.join(', ')));
    changedActions.push('details');
  }
  if (previous.status !== ticket.status) {
    historyEntries.push(recordHistory(ticket._id, req.user._id, 'status_changed', previous.status, ticket.status));
    changedActions.push('status');
  }
  if (previous.priority !== ticket.priority) {
    historyEntries.push(recordHistory(ticket._id, req.user._id, 'priority_changed', previous.priority, ticket.priority));
    changedActions.push('priority');
  }
  if (previous.assignedTo !== (ticket.assignedTo?.toString() || '')) {
    const oldAndNewIds = [previous.assignedTo, ticket.assignedTo?.toString()].filter(Boolean);
    const people = await User.find({ _id: { $in: oldAndNewIds } }).select('name');
    const names = new Map(people.map(person => [person._id.toString(), person.name]));
    historyEntries.push(recordHistory(
      ticket._id,
      req.user._id,
      'assignment_changed',
      previous.assignedTo ? names.get(previous.assignedTo) || 'Unknown user' : 'Unassigned',
      ticket.assignedTo ? names.get(ticket.assignedTo.toString()) || 'Unknown user' : 'Unassigned'
    ));
    changedActions.push('assignment');
  }
  if (displayDate(previous.dueDate) !== displayDate(ticket.dueDate)) {
    historyEntries.push(recordHistory(ticket._id, req.user._id, 'due_date_changed', displayDate(previous.dueDate), displayDate(ticket.dueDate)));
  }
  await Promise.all(historyEntries);
  const ticketNumber = ticket._id.toString().slice(-6).toUpperCase();
  const notifications = changedActions.length
    ? [notifyUser(ticket.createdBy, req.user._id, ticket._id, `Ticket #${ticketNumber} was updated (${changedActions.join(', ')}).`)]
    : [];
  if (previous.assignedTo !== (ticket.assignedTo?.toString() || '') && ticket.assignedTo) {
    notifications.push(notifyUser(ticket.assignedTo, req.user._id, ticket._id, `Ticket #${ticketNumber} was assigned to you.`));
  }
  await Promise.all(notifications.filter(Boolean));
  await ticket.populate('createdBy', 'name email');
  await ticket.populate('assignedTo', 'name email');
  await ticket.populate('resolvedBy', 'name email');
  res.json({ success: true, ticket });
});
export const deleteTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) throw httpError(404, 'Ticket not found');
  if (!canDelete(ticket, req.user)) throw httpError(403, 'You cannot delete this ticket');
  const bucket = getAttachmentBucket();
  const attachments = await bucket.find({ 'metadata.ticketId': ticket._id }).toArray();
  await Promise.all([
    ticket.deleteOne(),
    Comment.deleteMany({ ticket: ticket._id }),
    TicketHistory.deleteMany({ ticket: ticket._id }),
    Notification.deleteMany({ ticket: ticket._id }),
    ...attachments.map(file => bucket.delete(file._id))
  ]);
  res.json({ success: true, message: 'Ticket deleted' });
});
export const addComment = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) throw httpError(404, 'Ticket not found');
  if (!canAccess(ticket, req.user)) throw httpError(403, 'You cannot comment on this ticket');
  const body = req.body.body?.trim();
  if (!body || body.length > 1500) throw httpError(400, 'Comment must contain 1–1500 characters');
  const comment = await Comment.create({ ticket: ticket._id, author: req.user._id, body });
  await recordHistory(ticket._id, req.user._id, 'comment_added');
  await comment.populate('author', 'name role');
  const recipients = new Set([ticket.createdBy.toString(), ticket.assignedTo?.toString()].filter(Boolean));
  await Promise.all([...recipients].map(recipient =>
    notifyUser(recipient, req.user._id, ticket._id, `A new reply was added to ticket #${ticket._id.toString().slice(-6).toUpperCase()}.`)
  ).filter(Boolean));
  res.status(201).json({ success: true, comment });
});
export const rateTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) throw httpError(404, 'Ticket not found');
  if (ticket.createdBy.toString() !== req.user._id.toString()) throw httpError(403, 'Only the ticket requester can leave a rating');
  if (!['Resolved', 'Closed'].includes(ticket.status)) throw httpError(400, 'You can rate a ticket after it is resolved');
  const rating = Number(req.body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw httpError(400, 'Rating must be a whole number from 1 to 5');
  if (ticket.rating !== null && ticket.rating !== undefined) throw httpError(409, 'This ticket has already been rated');
  ticket.rating = rating;
  ticket.ratedAt = new Date();
  await ticket.save();
  await recordHistory(ticket._id, req.user._id, 'rated', '', String(rating));
  res.json({ success: true, ticket: { id: ticket._id, rating: ticket.rating, ratedAt: ticket.ratedAt } });
});
export const bulkUpdateTickets = asyncHandler(async (req, res) => {
  const { ticketIds, updates } = req.body;
  if (!Array.isArray(ticketIds) || ticketIds.length < 1 || ticketIds.length > 100) {
    throw httpError(400, 'Select between 1 and 100 tickets');
  }
  const ids = [...new Set(ticketIds.map(id => String(id)))];
  if (ids.length !== ticketIds.length || ids.some(id => !/^[a-f\d]{24}$/i.test(id))) {
    throw httpError(400, 'Ticket selection contains an invalid identifier');
  }
  if (!updates || typeof updates !== 'object' || Array.isArray(updates)) throw httpError(400, 'Choose a bulk update');
  const keys = Object.keys(updates);
  if (keys.length !== 1 || !['status', 'assignedTo'].includes(keys[0])) {
    throw httpError(400, 'Bulk updates support one status or assignee change at a time');
  }
  if (updates.status && !['Open', 'In Progress', 'Resolved', 'Closed'].includes(updates.status)) {
    throw httpError(400, 'Invalid ticket status');
  }
  let assignee = null;
  if (keys[0] === 'assignedTo' && updates.assignedTo) {
    assignee = await User.findById(updates.assignedTo).select('name role');
    if (!assignee || !staff(assignee)) throw httpError(400, 'Tickets can only be assigned to an agent or admin');
  }
  const tickets = await Ticket.find({ _id: { $in: ids } });
  if (tickets.length !== ids.length) throw httpError(404, 'One or more selected tickets were not found');
  if (updates.status === 'Closed' && tickets.some(ticket => !['Resolved', 'Closed'].includes(ticket.status))) {
    throw httpError(400, 'Resolve selected tickets before closing them');
  }
  const events = [];
  const notifications = [];
  for (const ticket of tickets) {
    if (keys[0] === 'status' && ticket.status !== updates.status) {
      const previousStatus = ticket.status;
      ticket.status = updates.status;
      updateResolutionMetadata(ticket, previousStatus, ticket.status, req.user._id);
      events.push(recordHistory(ticket._id, req.user._id, 'status_changed', previousStatus, ticket.status));
      notifications.push(notifyUser(
        ticket.createdBy, req.user._id, ticket._id,
        `Ticket #${ticket._id.toString().slice(-6).toUpperCase()} status changed to ${ticket.status}.`
      ));
    } else if (keys[0] === 'assignedTo') {
      const previousId = ticket.assignedTo?.toString() || '';
      const nextId = updates.assignedTo || '';
      if (previousId !== nextId) {
        ticket.assignedTo = nextId || null;
        const oldAssignee = previousId ? await User.findById(previousId).select('name') : null;
        events.push(recordHistory(
          ticket._id, req.user._id, 'assignment_changed',
          oldAssignee?.name || 'Unassigned', assignee?.name || 'Unassigned'
        ));
        if (assignee) notifications.push(notifyUser(
          assignee._id, req.user._id, ticket._id,
          `Ticket #${ticket._id.toString().slice(-6).toUpperCase()} was assigned to you.`
        ));
      }
    }
    await ticket.save();
  }
  await Promise.all([...events, ...notifications].filter(Boolean));
  res.json({ success: true, updated: tickets.length });
});
export const dashboardStats = asyncHandler(async (req, res) => {
  const filter = staff(req.user) ? {} : { createdBy: req.user._id };
  const [total, open, progress, resolved, urgent, overdue, recent] = await Promise.all([
    Ticket.countDocuments(filter), Ticket.countDocuments({ ...filter, status: 'Open' }),
    Ticket.countDocuments({ ...filter, status: 'In Progress' }), Ticket.countDocuments({ ...filter, status: 'Resolved' }),
    Ticket.countDocuments({ ...filter, priority: 'Urgent' }),
    Ticket.countDocuments({ ...filter, status: { $nin: ['Resolved', 'Closed'] }, dueDate: { $lt: new Date() } }),
    Ticket.find(filter).sort({ updatedAt: -1 }).limit(5).populate('createdBy', 'name')
  ]);
  res.json({ success: true, stats: { total, open, progress, resolved, urgent, overdue }, recent });
});
export const listAgents = asyncHandler(async (req, res) => {
  const agents = await User.find({ role: { $in: ['agent','admin'] } }).select('name email role');
  res.json({ success: true, agents });
});
