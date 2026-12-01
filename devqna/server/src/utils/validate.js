import mongoose from 'mongoose';
import { HttpError } from './http.js';

/** Returns a trimmed string, or '' for anything that is not a string (blocks query injection). */
export const str = (value) => (typeof value === 'string' ? value.trim() : '');

export const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function requireId(value, label = 'item') {
  if (!mongoose.isObjectIdOrHexString(value)) throw new HttpError(404, `That ${label} does not exist.`);
  return value;
}

function check(fields) {
  const failed = Object.fromEntries(Object.entries(fields).filter(([, message]) => message));
  if (Object.keys(failed).length) throw new HttpError(400, Object.values(failed)[0], failed);
}

const between = (value, min, max, label) =>
  value.length < min || value.length > max ? `${label} must be ${min} to ${max} characters.` : null;

export function parseRegistration(body = {}) {
  const username = str(body.username).toLowerCase();
  const name = str(body.name) || username;
  const email = str(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  check({
    username: /^[a-z0-9_]{3,20}$/.test(username)
      ? null
      : 'Username must be 3 to 20 letters, numbers or underscores.',
    name: between(name, 1, 50, 'Name'),
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 120 ? null : 'Enter a valid email address.',
    // bcrypt only reads the first 72 bytes, so longer passwords are rejected.
    password:
      password.length < 8 || Buffer.byteLength(password) > 72
        ? 'Password must be 8 to 72 characters.'
        : null,
  });
  return { username, name, email, password };
}

export function parseTags(value) {
  const list = Array.isArray(value) ? value : [];
  return [...new Set(list.map((tag) => str(tag).toLowerCase().replace(/\s+/g, '-')).filter(Boolean))];
}

export function parseQuestion(body = {}) {
  const title = str(body.title).replace(/\s+/g, ' ');
  const text = str(body.body);
  const tags = parseTags(body.tags);
  let tagError = null;
  if (tags.length < 1 || tags.length > 5) tagError = 'Add 1 to 5 tags.';
  else if (tags.some((tag) => !/^[a-z0-9][a-z0-9+#.-]{0,24}$/.test(tag))) {
    tagError = 'Tags can use letters, numbers, +, #, dots and hyphens (25 characters at most).';
  }
  check({
    title: between(title, 10, 150, 'Title'),
    body: between(text, 20, 10000, 'Question details'),
    tags: tagError,
  });
  return { title, body: text, tags };
}

export function parseAnswer(body = {}) {
  const text = str(body.body);
  check({ body: between(text, 10, 10000, 'Answer') });
  return { body: text };
}
