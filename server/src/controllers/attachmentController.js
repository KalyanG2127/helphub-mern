import mongoose from 'mongoose';
import { getAttachmentBucket } from '../utils/attachmentStorage.js';
import Ticket from '../models/Ticket.js';
import TicketHistory from '../models/TicketHistory.js';
import Notification from '../models/Notification.js';
import { canAccess, staff } from './ticketController.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';

export const isAllowedFile = file => {
  if (!Buffer.isBuffer(file.buffer)) return false;
  if (file.mimetype === 'application/pdf') return file.buffer.subarray(0, 5).toString() === '%PDF-';
  if (file.mimetype === 'image/png') return file.buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (file.mimetype === 'image/jpeg') return file.buffer[0] === 0xff && file.buffer[1] === 0xd8 && file.buffer[2] === 0xff;
  return false;
};

const findAccessibleTicket = async (id, user) => {
  const ticket = await Ticket.findById(id);
  if (!ticket) throw httpError(404, 'Ticket not found');
  if (!canAccess(ticket, user)) throw httpError(403, 'You cannot access attachments for this ticket');
  return ticket;
};

const attachmentInfo = file => ({
  id: file._id,
  name: file.metadata?.originalName || file.filename,
  size: file.length,
  uploadedAt: file.uploadDate,
  uploaderId: file.metadata?.uploaderId?.toString() || ''
});

export const listAttachments = asyncHandler(async (req, res) => {
  const ticket = await findAccessibleTicket(req.params.id, req.user);
  const files = await getAttachmentBucket().find({ 'metadata.ticketId': ticket._id }).toArray();
  res.json({ success: true, attachments: files.map(attachmentInfo) });
});

export const uploadAttachment = asyncHandler(async (req, res) => {
  const ticket = await findAccessibleTicket(req.params.id, req.user);
  if (!req.file) throw httpError(400, 'Choose a file to attach');
  if (!isAllowedFile(req.file)) throw httpError(415, 'Only valid PDF, PNG, or JPEG files are allowed');

  const originalName = req.file.originalname.split(/[\\/]/).pop().slice(0, 180) || 'attachment';
  const bucket = getAttachmentBucket();
  const uploadStream = bucket.openUploadStream(originalName, {
    contentType: req.file.mimetype,
    metadata: {
      ticketId: ticket._id,
      uploaderId: req.user._id,
      originalName,
      contentType: req.file.mimetype
    }
  });
  const fileId = await new Promise((resolve, reject) => {
    uploadStream.once('error', reject);
    uploadStream.once('finish', () => resolve(uploadStream.id));
    uploadStream.end(req.file.buffer);
  });
  const file = await bucket.find({ _id: fileId }).next();
  await TicketHistory.create({ ticket: ticket._id, actor: req.user._id, action: 'attachment_added', to: originalName });
  const recipients = [ticket.createdBy, ticket.assignedTo].filter(recipient => recipient && recipient.toString() !== req.user._id.toString());
  await Promise.all(recipients.map(recipient => Notification.create({
    recipient,
    actor: req.user._id,
    ticket: ticket._id,
    message: `A file was attached to ticket #${ticket._id.toString().slice(-6).toUpperCase()}.`
  })));
  res.status(201).json({ success: true, attachment: attachmentInfo(file) });
});

export const downloadAttachment = asyncHandler(async (req, res, next) => {
  const ticket = await findAccessibleTicket(req.params.id, req.user);
  if (!mongoose.isValidObjectId(req.params.fileId)) throw httpError(404, 'Attachment not found');
  const bucket = getAttachmentBucket();
  const file = await bucket.find({
    _id: new mongoose.Types.ObjectId(req.params.fileId),
    'metadata.ticketId': ticket._id
  }).next();
  if (!file) throw httpError(404, 'Attachment not found');
  const safeName = encodeURIComponent(file.metadata?.originalName || file.filename);
  res.set({
    'Content-Type': 'application/octet-stream',
    'Content-Disposition': `attachment; filename*=UTF-8''${safeName}`,
    'Content-Length': file.length,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'private, no-store'
  });
  const stream = bucket.openDownloadStream(file._id);
  stream.once('error', error => {
    if (!res.headersSent) next(error);
    else res.destroy(error);
  });
  stream.pipe(res);
});

export const deleteAttachment = asyncHandler(async (req, res) => {
  const ticket = await findAccessibleTicket(req.params.id, req.user);
  if (!mongoose.isValidObjectId(req.params.fileId)) throw httpError(404, 'Attachment not found');
  const bucket = getAttachmentBucket();
  const fileId = new mongoose.Types.ObjectId(req.params.fileId);
  const file = await bucket.find({ _id: fileId, 'metadata.ticketId': ticket._id }).next();
  if (!file) throw httpError(404, 'Attachment not found');
  if (!staff(req.user) && file.metadata?.uploaderId?.toString() !== req.user._id.toString()) {
    throw httpError(403, 'Only the uploader or support staff can delete this attachment');
  }
  await bucket.delete(fileId);
  await TicketHistory.create({ ticket: ticket._id, actor: req.user._id, action: 'attachment_removed', from: file.metadata?.originalName || file.filename });
  res.json({ success: true });
});
