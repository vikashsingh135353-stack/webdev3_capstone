import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });

function required(name) {
  const value = process.env[name];
  if (!value || value.startsWith('replace-with')) {
    throw new Error(`Missing ${name}. Run "npm run setup:env" or edit server/.env.`);
  }
  return value;
}

export const config = {
  port: Number(process.env.PORT) || 5050,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/devqna',
  accessSecret: required('JWT_ACCESS_SECRET'),
  refreshSecret: required('JWT_REFRESH_SECRET'),
  accessTtl: process.env.ACCESS_TOKEN_TTL || '15m',
  refreshDays: Number(process.env.REFRESH_TOKEN_DAYS) || 7,
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  authRateLimit: Number(process.env.AUTH_RATE_LIMIT) || 30,
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 12,
};

export const REPUTATION = { upvote: 5, accepted: 10 };
export const STALE_DAYS = 3;
export const ROLES = ['user', 'moderator', 'admin'];
