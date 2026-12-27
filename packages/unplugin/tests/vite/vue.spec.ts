import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { build } from 'vite';
import * as vite7 from 'vite-7';
import vue from '@vitejs/plugin-vue';
import { LODASH_MARK } from '../constants/marks.ts';
import { createFixture } from '../utils/createFixture.ts';
import { loadPlugin } from '../utils/loadPlugin.ts';
import { readScripts } from '../utils/readScripts.ts';

const CONFIG = { logLevel: 'silent', configFile: false, build: { minify: false, outDir: 'out' } } as const;

describe('vite build with Vue components', () => {
  it('should replace Lodash', async () => {
    const root = createFixture('dev-vue', 'vue-build');
    const esToolkit = await loadPlugin('vite');

    await build({ ...CONFIG, root, plugins: [vue()] });
    expect(readScripts(path.join(root, 'out'))).toContain(LODASH_MARK);

    await build({ ...CONFIG, root, plugins: [vue(), esToolkit({ onUnsupported: 'error' })] });
    expect(readScripts(path.join(root, 'out'))).not.toContain(LODASH_MARK);
  });

  it('should replace Lodash in Vite 7', async () => {
    const root = createFixture('dev-vue', 'vue-build-7');
    const esToolkit = await loadPlugin('vite');
    const plugins = [vue(), esToolkit({ onUnsupported: 'error' })] as any[];

    await vite7.build({ ...CONFIG, root, plugins });

    expect(readScripts(path.join(root, 'out'))).not.toContain(LODASH_MARK);
  });

  it('should explain the order of plugins when a component is not compiled', async () => {
    const root = createFixture('dev-vue', 'vue-order');
    const esToolkit = await loadPlugin('vite');

    await expect(build({ ...CONFIG, root, plugins: [esToolkit({ onUnsupported: 'error' }), vue()] })).rejects.toThrow(
      'put this plugin after the one that compiles it'
    );
  });
});
