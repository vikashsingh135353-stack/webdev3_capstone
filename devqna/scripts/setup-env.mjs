// Creates server/.env with fresh random JWT secrets. Never overwrites an existing file.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const path = (p) => fileURLToPath(new URL(p, import.meta.url));
const target = path('../server/.env');

if (existsSync(target)) {
  console.log('server/.env already exists, leaving it unchanged.');
} else {
  const template = readFileSync(path('../server/.env.example'), 'utf8');
  const filled = template.replace(/replace-with-a-long-random-string/g, () => randomBytes(48).toString('hex'));
  writeFileSync(target, filled);
  console.log('Created server/.env with new random secrets.');
}
