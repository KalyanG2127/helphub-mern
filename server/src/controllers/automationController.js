import mongoose from 'mongoose';
import AutomationRule from '../models/AutomationRule.js';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';

const categories = ['Technical', 'Billing', 'Account', 'General'];
const staffRoles = ['agent', 'admin'];

async function validateAssignee(id) {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, 'Choose a valid agent or admin');
  const assignee = await User.findById(id).select('name role');
  if (!assignee || !staffRoles.includes(assignee.role)) throw httpError(400, 'Automation rules can only assign tickets to an agent or admin');
  return assignee;
}

async function ensureCategoryAvailable(category, ruleId = null) {
  const filter = { category, enabled: true };
  if (ruleId) filter._id = { $ne: ruleId };
  if (await AutomationRule.exists(filter)) throw httpError(409, `An enabled rule already exists for ${category}`);
}

export const listAutomationRules = asyncHandler(async (_req, res) => {
  const rules = await AutomationRule.find().populate('assignedTo', 'name email role').sort({ createdAt: -1 });
  res.json({ success: true, rules });
});

export const createAutomationRule = asyncHandler(async (req, res) => {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const { category, assignedTo } = body;
  const enabled = body.enabled === undefined ? true : body.enabled;
  if (!name || name.length < 3 || name.length > 80) throw httpError(400, 'Rule name must contain 3–80 characters');
  if (!categories.includes(category)) throw httpError(400, 'Choose a valid ticket category');
  if (typeof enabled !== 'boolean') throw httpError(400, 'Rule enabled must be true or false');
  if (Object.keys(body).some(key => !['name', 'category', 'assignedTo', 'enabled'].includes(key))) throw httpError(400, 'Unsupported automation rule field');
  const assignee = await validateAssignee(assignedTo);
  if (enabled) await ensureCategoryAvailable(category);
  const rule = await AutomationRule.create({ name, category, assignedTo: assignee._id, enabled, createdBy: req.user._id });
  await rule.populate('assignedTo', 'name email role');
  res.status(201).json({ success: true, rule });
});

export const updateAutomationRule = asyncHandler(async (req, res) => {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(404, 'Automation rule not found');
  if (!Object.keys(body).length) throw httpError(400, 'Provide an automation rule update');
  const rule = await AutomationRule.findById(req.params.id);
  if (!rule) throw httpError(404, 'Automation rule not found');
  const nextName = body.name === undefined ? rule.name : typeof body.name === 'string' ? body.name.trim() : '';
  const nextCategory = body.category === undefined ? rule.category : body.category;
  const nextEnabled = body.enabled === undefined ? rule.enabled : body.enabled;
  if (typeof nextName !== 'string' || nextName.length < 3 || nextName.length > 80) throw httpError(400, 'Rule name must contain 3–80 characters');
  if (!categories.includes(nextCategory)) throw httpError(400, 'Choose a valid ticket category');
  if (typeof nextEnabled !== 'boolean') throw httpError(400, 'Rule enabled must be true or false');
  if (Object.keys(body).some(key => !['name', 'category', 'assignedTo', 'enabled'].includes(key))) throw httpError(400, 'Unsupported automation rule field');
  if (nextEnabled) await ensureCategoryAvailable(nextCategory, rule._id);
  if (body.assignedTo !== undefined) await validateAssignee(body.assignedTo);
  rule.name = nextName;
  rule.category = nextCategory;
  rule.enabled = nextEnabled;
  if (body.assignedTo !== undefined) rule.assignedTo = body.assignedTo;
  await rule.save();
  await rule.populate('assignedTo', 'name email role');
  res.json({ success: true, rule });
});

export const deleteAutomationRule = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(404, 'Automation rule not found');
  const rule = await AutomationRule.findByIdAndDelete(req.params.id);
  if (!rule) throw httpError(404, 'Automation rule not found');
  res.json({ success: true, message: 'Automation rule deleted' });
});
