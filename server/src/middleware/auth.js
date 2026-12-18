import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { httpError } from '../utils/httpError.js';

export const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) throw httpError(401, 'Authentication required');
  let payload;
  try { payload = jwt.verify(header.slice(7), process.env.JWT_SECRET); }
  catch { throw httpError(401, 'Invalid or expired token'); }
  const user = await User.findById(payload.sub);
  if (!user) throw httpError(401, 'Account no longer exists');
  req.user = user;
  next();
});
export const allowRoles = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) return next(httpError(403, 'You do not have permission'));
  next();
};
