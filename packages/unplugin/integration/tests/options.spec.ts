import { describe, expect, it } from 'vitest';
import { build } from 'esbuild';
import fs from 'node:fs';
import { buildWithEsbuild, buildWithRolldown, loadPlugin } from '../helpers/bundlers.ts';
import { createFixture, LODASH_MARK } from '../helpers/fixture.ts';

describe('options in a bundler', () => {
  it('leaves Lodash in excluded files and functions', async () => {
    const root = createFixture('app', 'options-exclude');
    const files = await buildWithRolldown({ root, entry: 'src/main.js', options: { exclude: /fake-cjs-dep/ } });

    expect(fs.readFileSync(files.file, 'utf8')).toContain(LODASH_MARK);
    expect(files.warnings.join('\n')).not.toContain('@es-toolkit/unplugin');

    const options = { excludeFunctions: ['merge'], onUnsupported: 'error' as const };
    const functions = await buildWithRolldown({ root, entry: 'src/main.js', options });

    expect(fs.readFileSync(functions.file, 'utf8')).toContain(LODASH_MARK);
  });

  it('does not report anything with `ignore`', async () => {
    const root = createFixture('app', 'options-ignore');
    const { warnings } = await buildWithEsbuild({ root, entry: 'src/kept.js', options: { onUnsupported: 'ignore' } });

    expect(warnings).toEqual([]);
  });

  it('keeps the loaders of esbuild, such as JSX in `.js` files', async () => {
    const root = createFixture('app', 'options-esbuild-jsx');
    const esToolkit = await loadPlugin('esbuild');

    fs.writeFileSync(`${root}/src/jsx.js`, `import _ from 'lodash';\nexport default <a>{_.map([])}</a>;`);

    const { outputFiles } = await build({
      entryPoints: [`${root}/src/jsx.js`],
      bundle: true,
      write: false,
      format: 'esm',
      external: ['react'],
      loader: { '.js': 'jsx' },
      plugins: [esToolkit()],
    });

    expect(outputFiles[0].text).toContain('React.createElement');
    expect(outputFiles[0].text).not.toContain(LODASH_MARK);
  });
});
