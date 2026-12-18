import mongoose from 'mongoose';

const ticketHistorySchema = new mongoose.Schema({
  ticket: { type: mongoose.Schema.Types.ObjectId, ref: 'Ticket', required: true, index: true },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  action: {
    type: String,
    enum: ['created', 'details_changed', 'status_changed', 'assignment_changed', 'automation_assigned', 'priority_changed', 'due_date_changed', 'comment_added', 'attachment_added', 'attachment_removed', 'rated'],
    required: true
  },
  from: { type: String, default: '' },
  to: { type: String, default: '' }
}, { timestamps: true });

export default mongoose.model('TicketHistory', ticketHistorySchema);
