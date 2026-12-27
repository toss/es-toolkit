import { once } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { startNext } from './startNext.ts';
import { readScripts } from '../../utils/readScripts.ts';

export async function buildNext(root: string, distDir: string, args: string[], env: Record<string, string> = {}) {
  const { child, logs } = startNext(root, ['build', ...args], { FIXTURE_DIST_DIR: distDir, ...env });
  const [exitCode] = await once(child, 'close');
  const output = logs.join('');

  if (exitCode !== 0) {
    return { exitCode, output, page: null, code: '' };
  }

  const html = fs.readFileSync(path.join(root, distDir, 'server/app/index.html'), 'utf8');

  return {
    exitCode,
    output,
    page: /<main.*<\/main>/s.exec(html)![0],
    code: readScripts(path.join(root, distDir)),
  };
}
