// Runs the API and the Vite dev server together, with no extra dependency.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const require = createRequire(join(root, 'client', 'package.json'));
const vite = join(dirname(require.resolve('vite/package.json')), 'bin', 'vite.js');

const run = (args, cwd) => spawn(process.execPath, args, { cwd: join(root, cwd), stdio: 'inherit' });
const children = [run(['--watch', 'src/index.js'], 'server'), run([vite], 'client')];

let stopping = false;
const stop = (code = 0) => {
  if (stopping) return;
  stopping = true;
  children.forEach((child) => child.kill());
  process.exitCode = code;
};
children.forEach((child) => child.on('exit', (code) => stop(code ?? 0)));
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
