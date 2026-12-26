import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { build } from 'vite';
import * as vite7 from 'vite-7';
import vue from '@vitejs/plugin-vue';
import { loadPlugin } from '../helpers/bundlers.ts';
import { createFixture, LODASH_MARK, readScripts } from '../helpers/fixture.ts';

const esToolkit = await loadPlugin('vite');

describe('Vue components', () => {
  const output = { logLevel: 'silent', configFile: false, build: { minify: false, outDir: 'out' } } as const;

  it('replaces Lodash in `vite build`', async () => {
    const root = createFixture('dev-vue', 'vue-build');

    await build({ ...output, root, plugins: [vue()] });
    expect(readScripts(path.join(root, 'out'))).toContain(LODASH_MARK);

    await build({ ...output, root, plugins: [vue(), esToolkit({ onUnsupported: 'error' })] });
    expect(readScripts(path.join(root, 'out'))).not.toContain(LODASH_MARK);
  });

  it('replaces Lodash in `vite build` of Vite 7', async () => {
    const root = createFixture('dev-vue', 'vue-build-7');
    const plugins = [vue(), esToolkit({ onUnsupported: 'error' })] as unknown as vite7.PluginOption[];

    await vite7.build({ ...output, root, plugins });
    expect(readScripts(path.join(root, 'out'))).not.toContain(LODASH_MARK);
  });

  it('explains the order of plugins when a component is not compiled', async () => {
    const root = createFixture('dev-vue', 'vue-order');

    await expect(build({ ...output, root, plugins: [esToolkit({ onUnsupported: 'error' }), vue()] })).rejects.toThrow(
      'put this plugin after the one that compiles it'
    );
  });
});
