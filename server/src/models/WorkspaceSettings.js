import mongoose from 'mongoose';

const workspaceSettingsSchema = new mongoose.Schema({
  key: { type: String, default: 'default', unique: true, immutable: true },
  workspaceName: { type: String, trim: true, minlength: 2, maxlength: 60, default: 'Customer Support' },
  defaultPriority: { type: String, enum: ['Low', 'Medium', 'High', 'Urgent'], default: 'Medium' }
}, { timestamps: true });

export default mongoose.model('WorkspaceSettings', workspaceSettingsSchema);
