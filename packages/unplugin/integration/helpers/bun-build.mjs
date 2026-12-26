// Runs in Bun, because `Bun.build` does not exist in Node.js.
import path from 'node:path';
import esToolkit from '@es-toolkit/unplugin/bun';

const { root, entry, options, directory } = JSON.parse(process.argv[2]);
const warnings = [];

console.warn = message => warnings.push(message);

const result = await Bun.build({
  entrypoints: [path.join(root, entry)],
  outdir: directory,
  naming: 'out.mjs',
  target: 'node',
  sourcemap: 'linked',
  plugins: options !== false ? [esToolkit(options)] : [],
});

if (!result.success) {
  throw new AggregateError(result.logs);
}

console.log(JSON.stringify(warnings));
