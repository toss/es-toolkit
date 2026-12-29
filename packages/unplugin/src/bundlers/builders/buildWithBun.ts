import { execFileSync } from 'node:child_process';
import path from 'node:path';
import type { BuildInput } from './types/BuildInput.ts';
import { getOutputDirectory } from './utils/getOutputDirectory.ts';

export async function buildWithBun(input: BuildInput) {
  const directory = getOutputDirectory(input);
  const bun = path.resolve(import.meta.dirname, '../../../node_modules/.bin/bun');
  const script = path.join(import.meta.dirname, 'scripts/build-with-bun.mjs');

  // `Bun.build` does not exist in Node.js.
  const stdout = execFileSync(bun, [script, JSON.stringify({ ...input, directory })], {
    cwd: input.root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  return { file: path.join(directory, 'out.mjs'), warnings: JSON.parse(stdout) };
}
