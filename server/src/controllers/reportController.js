import Ticket from '../models/Ticket.js';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getReportSummary = asyncHandler(async (_req, res) => {
  const weekStart = new Date();
  weekStart.setUTCHours(0, 0, 0, 0);
  weekStart.setUTCDate(weekStart.getUTCDate() - 6);
  const now = new Date();
  const [total, statuses, priorities, categories, overdue, unassigned, rating, dailyRows, workloadRows] = await Promise.all([
    Ticket.countDocuments(),
    Ticket.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Ticket.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } }]),
    Ticket.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
    Ticket.countDocuments({ status: { $nin: ['Resolved', 'Closed'] }, dueDate: { $lt: now } }),
    Ticket.countDocuments({ status: { $nin: ['Resolved', 'Closed'] }, assignedTo: null }),
    Ticket.aggregate([
      { $match: { rating: { $ne: null } } },
      { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } }
    ]),
    Ticket.aggregate([
      { $match: { createdAt: { $gte: weekStart } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'UTC' } }, count: { $sum: 1 } } }
    ]),
    Ticket.aggregate([
      { $match: { assignedTo: { $ne: null } } },
      { $group: {
        _id: '$assignedTo',
        assigned: { $sum: 1 },
        active: { $sum: { $cond: [{ $in: ['$status', ['Open', 'In Progress']] }, 1, 0] } },
        resolved: { $sum: { $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0] } }
      } },
      { $sort: { active: -1, assigned: -1 } },
      { $limit: 8 }
    ])
  ]);
  const staff = await User.find({ _id: { $in: workloadRows.map(row => row._id) } }).select('name role').lean();
  const staffById = new Map(staff.map(member => [member._id.toString(), member]));
  const dailyByDate = new Map(dailyRows.map(row => [row._id, row.count]));
  const daily = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setUTCDate(date.getUTCDate() + index);
    const key = date.toISOString().slice(0, 10);
    return { date: key, count: dailyByDate.get(key) || 0 };
  });
  res.json({
    success: true,
    report: {
      total,
      statuses: Object.fromEntries(statuses.map(row => [row._id, row.count])),
      priorities: Object.fromEntries(priorities.map(row => [row._id, row.count])),
      categories: Object.fromEntries(categories.map(row => [row._id, row.count])),
      overdue,
      unassigned,
      satisfaction: { average: rating[0]?.average || 0, count: rating[0]?.count || 0 },
      daily,
      workload: workloadRows.map(row => ({
        ...row,
        member: staffById.get(row._id.toString()) || null
      }))
    }
  });
});
