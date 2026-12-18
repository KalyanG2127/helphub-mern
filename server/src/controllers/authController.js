import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';

const issueToken = (user) => jwt.sign({ sub: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
const safeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone || '',
  department: user.department || '',
  jobTitle: user.jobTitle || '',
  role: user.role,
  createdAt: user.createdAt
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) throw httpError(400, 'Name, email and password are required');
  if (!/^\S+@\S+\.\S+$/.test(email)) throw httpError(400, 'Enter a valid email address');
  if (password.length < 8) throw httpError(400, 'Password must be at least 8 characters');
  const role = process.env.ALLOW_ROLE_SELECTION === 'true' && ['user','agent','admin'].includes(req.body.role) ? req.body.role : 'user';
  const user = await User.create({ name, email, password, role });
  res.status(201).json({ success: true, token: issueToken(user), user: safeUser(user) });
});
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw httpError(400, 'Email and password are required');
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user || !(await user.comparePassword(password))) throw httpError(401, 'Incorrect email or password');
  res.json({ success: true, token: issueToken(user), user: safeUser(user) });
});
export const me = asyncHandler(async (req, res) => res.json({ success: true, user: safeUser(req.user) }));
export const updateMe = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.toLowerCase().trim() : '';
  if (name.length < 2 || name.length > 60) throw httpError(400, 'Name must contain 2–60 characters');
  if (!/^\S+@\S+\.\S+$/.test(email)) throw httpError(400, 'Enter a valid email address');
  const optionalFields = ['phone', 'department', 'jobTitle'];
  const profile = {};
  for (const field of optionalFields) {
    if (body[field] === undefined) continue;
    if (typeof body[field] !== 'string') throw httpError(400, `${field} must be text`);
    profile[field] = body[field].trim();
  }
  if ((profile.phone || '').length > 30) throw httpError(400, 'Phone number must be 30 characters or fewer');
  if (profile.phone && (!/^\+?[\d\s().-]{7,30}$/.test(profile.phone) || (profile.phone.match(/\d/g) || []).length < 7)) {
    throw httpError(400, 'Enter a valid phone number');
  }
  for (const field of ['department', 'jobTitle']) {
    if ((profile[field] || '').length > 80) throw httpError(400, `${field === 'jobTitle' ? 'Job title' : 'Department'} must be 80 characters or fewer`);
  }
  const existingUser = await User.findOne({ email, _id: { $ne: req.user._id } });
  if (existingUser) throw httpError(409, 'An account with this email already exists');
  req.user.name = name;
  req.user.email = email;
  for (const [field, value] of Object.entries(profile)) req.user[field] = value;
  await req.user.save();
  res.json({ success: true, user: safeUser(req.user) });
});
