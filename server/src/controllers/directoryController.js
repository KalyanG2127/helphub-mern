import Ticket from '../models/Ticket.js';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listTeamMembers = asyncHandler(async (_req, res) => {
  const [members, workloads] = await Promise.all([
    User.find({ role: { $in: ['agent', 'admin'] } })
      .select('name email role department jobTitle createdAt')
      .sort({ name: 1 })
      .lean(),
    Ticket.aggregate([
      { $match: { assignedTo: { $ne: null } } },
      { $group: {
        _id: '$assignedTo',
        assigned: { $sum: 1 },
        active: { $sum: { $cond: [{ $in: ['$status', ['Open', 'In Progress']] }, 1, 0] } },
        resolved: { $sum: { $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0] } }
      } }
    ])
  ]);
  const workloadById = new Map(workloads.map(item => [item._id.toString(), item]));
  res.json({
    success: true,
    team: members.map(member => ({
      ...member,
      workload: workloadById.get(member._id.toString()) || { assigned: 0, active: 0, resolved: 0 }
    }))
  });
});

export const listCustomers = asyncHandler(async (_req, res) => {
  const [customers, ticketCounts] = await Promise.all([
    User.find({ role: 'user' })
      .select('name email department jobTitle createdAt')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean(),
    Ticket.aggregate([
      { $group: {
        _id: '$createdBy',
        tickets: { $sum: 1 },
        open: { $sum: { $cond: [{ $in: ['$status', ['Open', 'In Progress']] }, 1, 0] } },
        resolved: { $sum: { $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0] } },
        lastActivity: { $max: '$updatedAt' }
      } }
    ])
  ]);
  const countById = new Map(ticketCounts.map(item => [item._id.toString(), item]));
  res.json({
    success: true,
    customers: customers.map(customer => ({
      ...customer,
      activity: countById.get(customer._id.toString()) || { tickets: 0, open: 0, resolved: 0, lastActivity: null }
    }))
  });
});
