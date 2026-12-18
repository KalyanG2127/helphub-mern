import Notification from '../models/Notification.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const [notifications, unread] = await Promise.all([
    Notification.find({ recipient: req.user._id })
      .populate('actor', 'name')
      .populate('ticket', 'title')
      .sort({ createdAt: -1 })
      .limit(25),
    Notification.countDocuments({ recipient: req.user._id, readAt: null })
  ]);
  res.json({ success: true, notifications, unread });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user._id, readAt: null },
    { readAt: new Date() },
    { new: true }
  );
  if (!notification) {
    const exists = await Notification.exists({ _id: req.params.id, recipient: req.user._id });
    if (!exists) throw httpError(404, 'Notification not found');
  }
  res.json({ success: true });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipient: req.user._id, readAt: null }, { readAt: new Date() });
  res.json({ success: true });
});
