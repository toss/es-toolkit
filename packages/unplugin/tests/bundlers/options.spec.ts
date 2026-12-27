import { describe, expect, it } from 'vitest';
import { build } from 'esbuild';
import fs from 'node:fs';
import { buildWithEsbuild } from './builders/buildWithEsbuild.ts';
import { buildWithRolldown } from './builders/buildWithRolldown.ts';
import { LODASH_MARK } from '../constants/marks.ts';
import { createFixture } from '../utils/createFixture.ts';
import { loadPlugin } from '../utils/loadPlugin.ts';

describe('options', () => {
  it('should leave Lodash in excluded files', async () => {
    const root = createFixture('app', 'options-exclude');

    const { file, warnings } = await buildWithRolldown({
      root,
      entry: 'src/main.js',
      options: { exclude: /fake-cjs-dep/ },
    });

    expect(fs.readFileSync(file, 'utf8')).toContain(LODASH_MARK);
    expect(warnings.join('\n')).not.toContain('@es-toolkit/unplugin');
  });

  it('should leave excluded functions in Lodash without a report', async () => {
    const root = createFixture('app', 'options-exclude-functions');

    const { file } = await buildWithRolldown({
      root,
      entry: 'src/main.js',
      options: { excludeFunctions: ['merge'], onUnsupported: 'error' },
    });

    expect(fs.readFileSync(file, 'utf8')).toContain(LODASH_MARK);
  });

  it('should not report anything with `ignore`', async () => {
    const root = createFixture('app', 'options-ignore');

    const { warnings } = await buildWithEsbuild({ root, entry: 'src/kept.js', options: { onUnsupported: 'ignore' } });

    expect(warnings).toEqual([]);
  });

  it('should keep the loaders of esbuild, such as JSX in `.js` files', async () => {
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
