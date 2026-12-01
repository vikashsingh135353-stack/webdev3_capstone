import { User } from '../models/index.js';
import { verifyAccessToken } from '../services/tokens.js';
import { HttpError } from '../utils/http.js';

async function userFromHeader(req) {
  const [scheme, token] = (req.get('authorization') || '').split(' ');
  if (scheme !== 'Bearer' || !token) return null;
  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw new HttpError(401, 'Your session has expired. Log in again.');
  }
  // Read the user on every request so role changes apply immediately.
  const user = await User.findById(payload.sub);
  if (!user) throw new HttpError(401, 'This account no longer exists.');
  return user;
}

export async function requireAuth(req, res, next) {
  req.user = await userFromHeader(req);
  if (!req.user) throw new HttpError(401, 'Log in to do that.');
  next();
}

export async function optionalAuth(req, res, next) {
  req.user = await userFromHeader(req);
  next();
}

/** Role-based access control. Always place after requireAuth. */
export const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      throw new HttpError(403, 'Your role does not allow this action.');
    }
    next();
  };
