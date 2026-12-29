import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import User from '../models/User.js';

dotenv.config();

export const protect = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ message: 'Not authorized, token failed' });
  }

  try {
    // Re-read the user so deleted accounts and role changes take effect immediately
    const user = await User.findById(decoded.id).select('_id email role');
    if (!user) {
      return res.status(401).json({ message: 'Not authorized, user no longer exists' });
    }
    req.user = { id: user._id.toString(), _id: user._id, email: user.email, role: user.role };
    next();
  } catch (error) {
    next(error);
  }
};

const requireRoles = (roles, label) => (req, res, next) => {
  if (req.user && roles.includes(req.user.role)) {
    return next();
  }
  return res.status(403).json({ message: `Not authorized as ${label}` });
};

export const admin = requireRoles(['admin'], 'admin');
export const hr = requireRoles(['hr', 'admin'], 'HR');
export const team = requireRoles(['team', 'hr', 'admin'], 'team member');
