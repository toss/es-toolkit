import path from 'node:path';
import { rollup } from 'rollup';
import commonjs from '@rollup/plugin-commonjs';
import { nodeResolve } from '@rollup/plugin-node-resolve';
import type { BuildInput } from './types/BuildInput.ts';
import { getOutputDirectory } from './utils/getOutputDirectory.ts';
import { loadPlugin } from '../../utils/loadPlugin.ts';

export async function buildWithRollup(input: BuildInput) {
  const esToolkit = await loadPlugin('rollup');
  const file = path.join(getOutputDirectory(input), 'out.mjs');
  const warnings: string[] = [];

  const bundle = await rollup({
    input: path.join(input.root, input.entry),
    onwarn: ({ message }) => warnings.push(message),
    plugins: [input.options !== false && esToolkit(input.options), nodeResolve(), commonjs()],
  });

  await bundle.write({ file, format: 'es', sourcemap: true });

  return { file, warnings };
}
