import { execFileSync } from 'node:child_process';
import path from 'node:path';
import type { BuildInput } from './types/BuildInput.ts';
import { getOutputDirectory } from './utils/getOutputDirectory.ts';

interface FarmBuildInput extends BuildInput {
  persistentCache?: boolean;
}

export async function buildWithFarm(input: FarmBuildInput) {
  const directory = getOutputDirectory(input);
  const script = path.join(import.meta.dirname, 'scripts/build-with-farm.mjs');

  // Farm exits the process when a build fails.
  const stdout = execFileSync(process.execPath, [script, JSON.stringify({ ...input, directory })], {
    cwd: input.root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  return { file: path.join(directory, 'out.mjs'), warnings: JSON.parse(stdout.slice(stdout.lastIndexOf('\n[') + 1)) };
}
