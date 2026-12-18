import WorkspaceSettings from '../models/WorkspaceSettings.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';

const defaults = { workspaceName: 'Customer Support', defaultPriority: 'Medium' };
const priorities = ['Low', 'Medium', 'High', 'Urgent'];

export const getWorkspaceSettings = asyncHandler(async (_req, res) => {
  const settings = await WorkspaceSettings.findOne({ key: 'default' }).lean();
  res.json({ success: true, settings: settings || defaults });
});

export const updateWorkspaceSettings = asyncHandler(async (req, res) => {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const updates = {};
  if (body.workspaceName !== undefined) {
    if (typeof body.workspaceName !== 'string') throw httpError(400, 'Workspace name must be text');
    const workspaceName = body.workspaceName.trim();
    if (workspaceName.length < 2 || workspaceName.length > 60) throw httpError(400, 'Workspace name must contain 2–60 characters');
    updates.workspaceName = workspaceName;
  }
  if (body.defaultPriority !== undefined) {
    if (!priorities.includes(body.defaultPriority)) throw httpError(400, 'Choose a valid default priority');
    updates.defaultPriority = body.defaultPriority;
  }
  if (Object.keys(body).some(key => !['workspaceName', 'defaultPriority'].includes(key))) {
    throw httpError(400, 'Unsupported workspace setting');
  }
  if (!Object.keys(updates).length) throw httpError(400, 'Provide a workspace setting to update');
  const settings = await WorkspaceSettings.findOneAndUpdate(
    { key: 'default' },
    { $set: updates },
    { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.json({ success: true, settings });
});
