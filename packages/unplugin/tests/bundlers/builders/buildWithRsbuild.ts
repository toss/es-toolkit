import path from 'node:path';
import { createRsbuild } from '@rsbuild/core';
import type { BuildInput } from './types/BuildInput.ts';
import { getOutputDirectory } from './utils/getOutputDirectory.ts';
import { loadPlugin } from '../../utils/loadPlugin.ts';

export async function buildWithRsbuild(input: BuildInput) {
  const esToolkit = await loadPlugin('rsbuild');
  const directory = getOutputDirectory(input);
  const warnings: string[] = [];

  const rsbuild = await createRsbuild({
    cwd: input.root,
    config: {
      logLevel: 'silent',
      plugins: input.options !== false ? [esToolkit(input.options)] : [],
      source: { entry: { out: path.join(input.root, input.entry) } },
      output: {
        target: 'node',
        distPath: { root: directory },
        filename: { js: '[name].cjs' },
        module: false,
        minify: false,
        // The default only maps lines, and the tests also check columns.
        sourceMap: { js: 'source-map' },
      },
    },
  });

  rsbuild.onAfterBuild(({ stats }) => {
    const { warnings: messages = [] } = stats!.toJson({ all: false, warnings: true });

    warnings.push(...messages.map(({ message }) => message));
  });

  await rsbuild.build();

  return { file: path.join(directory, 'out.cjs'), warnings };
}
