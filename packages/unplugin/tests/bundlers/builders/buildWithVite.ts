import path from 'node:path';
import { build, createLogger } from 'vite';
import type { BuildInput } from './types/BuildInput.ts';
import { getOutputDirectory } from './utils/getOutputDirectory.ts';
import { loadPlugin } from '../../utils/loadPlugin.ts';

export async function buildWithVite(input: BuildInput) {
  const esToolkit = await loadPlugin('vite');
  const directory = getOutputDirectory(input);
  const warnings: string[] = [];
  const logger = createLogger('silent');

  logger.warn = message => warnings.push(message);

  await build({
    root: input.root,
    configFile: false,
    logLevel: 'silent',
    customLogger: logger,
    plugins: [input.options !== false && esToolkit(input.options)],
    ssr: { noExternal: true },
    build: {
      ssr: input.entry,
      outDir: directory,
      sourcemap: true,
      minify: false,
      rollupOptions: { output: { entryFileNames: 'out.mjs', format: 'es' } },
    },
  });

  return { file: path.join(directory, 'out.mjs'), warnings };
}
