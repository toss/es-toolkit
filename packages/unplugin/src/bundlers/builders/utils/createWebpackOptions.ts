import path from 'node:path';
import { getOutputDirectory } from './getOutputDirectory.ts';
import type { BuildInput } from '../types/BuildInput.ts';

export function createWebpackOptions(input: BuildInput) {
  return {
    mode: 'production' as const,
    context: input.root,
    entry: path.join(input.root, input.entry),
    target: 'node' as const,
    devtool: 'source-map' as const,
    optimization: { minimize: false },
    output: { path: getOutputDirectory(input), filename: 'out.mjs', module: true },
  };
}
