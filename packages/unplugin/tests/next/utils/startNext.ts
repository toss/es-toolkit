import { spawn } from 'node:child_process';
import path from 'node:path';

const NEXT = path.resolve(import.meta.dirname, '../../../node_modules/next/dist/bin/next');

export function startNext(root: string, args: string[], env: Record<string, string>) {
  const child = spawn(process.execPath, [NEXT, ...args], {
    cwd: root,
    env: {
      ...process.env,
      // Vitest sets `NODE_ENV` to `test`, which Next.js does not expect.
      NODE_ENV: args[0] === 'dev' ? 'development' : 'production',
      NEXT_TELEMETRY_DISABLED: '1',
      ...env,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const logs: string[] = [];

  child.stdout.on('data', chunk => logs.push(String(chunk)));
  child.stderr.on('data', chunk => logs.push(String(chunk)));

  return { child, logs };
}
