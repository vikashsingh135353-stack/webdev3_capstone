import { Router } from 'express';
import bcrypt from 'bcrypt';
import { config } from '../config.js';
import { Session, User } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';
import {
  REFRESH_COOKIE,
  clearRefreshCookie,
  readCookie,
  startSession,
  verifyRefreshToken,
} from '../services/tokens.js';
import { HttpError } from '../utils/http.js';
import { parseRegistration, str } from '../utils/validate.js';

const router = Router();
const limiter = rateLimit({ max: config.authRateLimit, windowMs: 10 * 60 * 1000 });
// Compared against when the email is unknown, so both failures take about the same time.
const dummyHash = bcrypt.hashSync('not-a-real-password', config.bcryptRounds);

router.post('/register', limiter, async (req, res) => {
  const { password, ...data } = parseRegistration(req.body);
  if (await User.exists({ email: data.email })) throw new HttpError(409, 'That email is already registered.');
  if (await User.exists({ username: data.username })) throw new HttpError(409, 'That username is already taken.');
  // The role is never read from the request: everyone starts as a normal user.
  const user = await User.create({ ...data, passwordHash: await bcrypt.hash(password, config.bcryptRounds) });
  res.status(201).json(await startSession(res, user));
});

router.post('/login', limiter, async (req, res) => {
  const email = str(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const user = email ? await User.findOne({ email }).select('+passwordHash') : null;
  const matches = await bcrypt.compare(password, user?.passwordHash || dummyHash);
  if (!user || !matches) throw new HttpError(401, 'Email or password is incorrect.');
  res.json(await startSession(res, user));
});

/** Swaps a valid refresh token for a new access token and a new refresh token. */
router.post('/refresh', async (req, res) => {
  const token = readCookie(req, REFRESH_COOKIE);
  // Visitors who are not logged in are normal, so this is not an error.
  if (!token) return res.json({ accessToken: null, user: null });

  const reject = () => {
    clearRefreshCookie(res);
    throw new HttpError(401, 'Your session has expired. Log in again.');
  };
  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    reject();
  }
  const session = await Session.findOneAndDelete({ tokenId: payload.jti });
  if (!session) {
    // A correctly signed token that was already used may be stolen: end every session.
    await Session.deleteMany({ user: payload.sub });
    reject();
  }
  const user = await User.findById(payload.sub);
  if (!user) reject();
  res.json(await startSession(res, user));
});

router.post('/logout', async (req, res) => {
  const token = readCookie(req, REFRESH_COOKIE);
  if (token) {
    try {
      await Session.deleteOne({ tokenId: verifyRefreshToken(token).jti });
    } catch {
      // An invalid token has no session to remove.
    }
  }
  clearRefreshCookie(res);
  res.status(204).end();
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user.toPublic({ withEmail: true }) });
});

export default router;
