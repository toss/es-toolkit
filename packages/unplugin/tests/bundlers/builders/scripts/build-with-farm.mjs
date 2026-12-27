import path from 'node:path';
import esToolkit from '@es-toolkit/unplugin/farm';
import { build } from '@farmfe/core';

const { root, entry, options, directory } = JSON.parse(process.argv[2]);
const warnings = [];

console.warn = message => warnings.push(message);

await build({
  root,
  plugins: options !== false ? esToolkit(options) : [],
  compilation: {
    input: { out: path.join(root, entry) },
    output: {
      path: path.relative(root, directory),
      targetEnv: 'node',
      format: 'esm',
      entryFilename: '[entryName].mjs',
    },
    partialBundling: { enforceResources: [{ name: 'out', test: ['.+'] }] },
    sourcemap: 'all',
    minify: false,
    presetEnv: false,
    persistentCache: false,
  },
});

console.log(`\n${JSON.stringify(warnings)}`);
