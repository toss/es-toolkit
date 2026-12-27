import { build } from 'esbuild';
import path from 'node:path';
import type { BuildInput } from './types/BuildInput.ts';
import { getOutputDirectory } from './utils/getOutputDirectory.ts';
import { loadPlugin } from '../../utils/loadPlugin.ts';

export async function buildWithEsbuild(input: BuildInput) {
  const esToolkit = await loadPlugin('esbuild');
  const file = path.join(getOutputDirectory(input), 'out.mjs');

  const { warnings } = await build({
    entryPoints: [path.join(input.root, input.entry)],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: file,
    sourcemap: true,
    logLevel: 'silent',
    plugins: input.options !== false ? [esToolkit(input.options)] : [],
  });

  return { file, warnings: warnings.map(({ text }) => text) };
}
