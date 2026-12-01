import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { config } from '../config.js';
import { Session } from '../models/index.js';

export const REFRESH_COOKIE = 'devqna_refresh';

const cookieOptions = () => ({
  httpOnly: true, // JavaScript on the page cannot read it
  sameSite: 'strict',
  secure: config.cookieSecure,
  path: '/api/auth',
});

export const signAccessToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role }, config.accessSecret, {
    expiresIn: config.accessTtl,
    algorithm: 'HS256',
  });

export const verifyAccessToken = (token) =>
  jwt.verify(token, config.accessSecret, { algorithms: ['HS256'] });

export const verifyRefreshToken = (token) =>
  jwt.verify(token, config.refreshSecret, { algorithms: ['HS256'] });

/** Creates a session, sets the refresh cookie and returns the response body. */
export async function startSession(res, user) {
  const tokenId = randomUUID();
  const maxAge = config.refreshDays * 24 * 60 * 60 * 1000;
  await Session.create({ user: user._id, tokenId, expiresAt: new Date(Date.now() + maxAge) });
  const refresh = jwt.sign({ sub: user.id, jti: tokenId }, config.refreshSecret, {
    expiresIn: `${config.refreshDays}d`,
    algorithm: 'HS256',
  });
  res.cookie(REFRESH_COOKIE, refresh, { ...cookieOptions(), maxAge });
  return { accessToken: signAccessToken(user), user: user.toPublic({ withEmail: true }) };
}

export const clearRefreshCookie = (res) => res.clearCookie(REFRESH_COOKIE, cookieOptions());

export function readCookie(req, name) {
  for (const part of (req.headers.cookie || '').split(';')) {
    const index = part.indexOf('=');
    if (index > -1 && part.slice(0, index).trim() === name) return part.slice(index + 1).trim();
  }
  return null;
}
