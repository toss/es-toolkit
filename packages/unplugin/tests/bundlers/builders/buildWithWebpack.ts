import path from 'node:path';
import webpack from 'webpack';
import type { BuildInput } from './types/BuildInput.ts';
import { createWebpackOptions } from './utils/createWebpackOptions.ts';
import { getOutputDirectory } from './utils/getOutputDirectory.ts';
import { runCompiler } from './utils/runCompiler.ts';
import { loadPlugin } from '../../utils/loadPlugin.ts';

export async function buildWithWebpack(input: BuildInput) {
  const esToolkit = await loadPlugin('webpack');
  const compiler = webpack({
    ...createWebpackOptions(input),
    plugins: input.options !== false ? [esToolkit(input.options)] : [],
  });

  const { errors, warnings } = await runCompiler(compiler!);

  if (errors.length > 0) {
    throw new Error(errors.join('\n'));
  }

  return { file: path.join(getOutputDirectory(input), 'out.mjs'), warnings };
}
