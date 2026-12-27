import path from 'node:path';
import { rolldown } from 'rolldown';
import type { BuildInput } from './types/BuildInput.ts';
import { getOutputDirectory } from './utils/getOutputDirectory.ts';
import { loadPlugin } from '../../utils/loadPlugin.ts';

export async function buildWithRolldown(input: BuildInput) {
  const esToolkit = await loadPlugin('rolldown');
  const file = path.join(getOutputDirectory(input), 'out.mjs');
  const warnings: string[] = [];

  const bundle = await rolldown({
    cwd: input.root,
    input: input.entry,
    platform: 'node',
    onLog: (_, { message }) => warnings.push(message),
    plugins: [input.options !== false && esToolkit(input.options)],
  });

  await bundle.write({ file, format: 'es', sourcemap: true });

  return { file, warnings };
}
