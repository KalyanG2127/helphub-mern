import mongoose from 'mongoose';

const automationRuleSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 3, maxlength: 80 },
  category: { type: String, enum: ['Technical', 'Billing', 'Account', 'General'], required: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  enabled: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

automationRuleSchema.index({ category: 1, enabled: 1 });
export default mongoose.model('AutomationRule', automationRuleSchema);
