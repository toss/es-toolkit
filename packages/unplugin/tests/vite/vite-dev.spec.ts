import { describe, expect, it } from 'vitest';
import * as vite from 'vite';
import * as vite7 from 'vite-7';
import vue from '@vitejs/plugin-vue';
import { expectNoReload } from './utils/expectNoReload.ts';
import { expectOriginalLodash } from './utils/expectOriginalLodash.ts';
import { loadWithDevServer } from './utils/loadWithDevServer.ts';
import { createFixture } from '../utils/createFixture.ts';
import { loadPlugin } from '../utils/loadPlugin.ts';

const SUBPATHS = [
  'es-toolkit/array/chunk',
  'es-toolkit/compat/isEqual',
  'es-toolkit/function/debounce',
  'es-toolkit/function/throttle',
  'es-toolkit/math/range',
  'es-toolkit/math/sum',
];

describe('the dev server of Vite 8', () => {
  it('should find the subpaths in the first scan, and not replace Lodash', async () => {
    const root = createFixture('dev', 'dev-vite-8');
    const esToolkit = await loadPlugin('vite');

    const result = await loadWithDevServer(vite, root, '/src/main.js', { plugins: [esToolkit()] });

    expectNoReload(result);
    expectOriginalLodash(result.modules);
    expect(result.scanned).toEqual([...SUBPATHS, 'fake-cjs-dep', 'lodash', 'lodash/get']);
  });

  it('should reload the page without the optimizer settings', async () => {
    const root = createFixture('dev', 'dev-vite-8-control');
    const esToolkit = await loadPlugin('vite');
    const plugins = esToolkit().map(plugin => ({ ...plugin, config: undefined }));

    const result = await loadWithDevServer(vite, root, '/src/main.js', { plugins });

    expect(result.discovered).toEqual(SUBPATHS);
    expect(result.logs.join('\n')).toContain('optimized dependencies changed. reloading');
  });

  it('should keep the optimizer plugins of the user', async () => {
    const root = createFixture('dev', 'dev-vite-8-merge');
    const esToolkit = await loadPlugin('vite');
    const seen: string[] = [];

    const result = await loadWithDevServer(vite, root, '/src/main.js', {
      plugins: [esToolkit()],
      optimizeDeps: {
        include: ['lodash/set'],
        rolldownOptions: { plugins: [{ name: 'user', transform: (_, id) => void seen.push(id) }] },
      },
    });

    expectNoReload(result);
    expect(result.scanned).toEqual([...SUBPATHS, 'fake-cjs-dep', 'lodash', 'lodash/get', 'lodash/set']);
    expect(seen.some(id => id.endsWith('/src/main.js'))).toBe(true);
  });

  it('should do nothing when `subpathImports` is off', async () => {
    const root = createFixture('dev', 'dev-vite-8-off');
    const esToolkit = await loadPlugin('vite');

    const result = await loadWithDevServer(vite, root, '/src/main.js', {
      plugins: [esToolkit({ subpathImports: false })],
    });

    expectNoReload(result);
    expectOriginalLodash(result.modules);
    expect(result.scanned).toEqual([
      'es-toolkit',
      'es-toolkit/compat',
      'es-toolkit/math',
      'fake-cjs-dep',
      'lodash',
      'lodash/get',
    ]);
  });

  it('should find the subpaths in Vue components', async () => {
    const root = createFixture('dev-vue', 'dev-vite-8-vue');
    const esToolkit = await loadPlugin('vite');

    const result = await loadWithDevServer(vite, root, '/src/main.js', { plugins: [vue(), esToolkit()] });

    expectNoReload(result);
    // Vite adds `import 'es-toolkit'` to the script of a component when it scans, so it also finds the root.
    expect(result.scanned).toEqual(['es-toolkit', 'es-toolkit/array/chunk', 'lodash', 'vue']);
    expect(result.modules.get('/src/App.vue')).toContain('es-toolkit_array_chunk');
  });
});

describe('the dev server of Vite 7', () => {
  it('should find the subpaths in the first scan, and not replace Lodash', async () => {
    const root = createFixture('dev', 'dev-vite-7');
    const esToolkit = await loadPlugin('vite');

    const result = await loadWithDevServer(vite7 as any, root, '/src/main.js', { plugins: [esToolkit()] });

    expectNoReload(result);
    expectOriginalLodash(result.modules);
    expect(result.scanned).toEqual([...SUBPATHS, 'fake-cjs-dep', 'lodash', 'lodash/get']);
  });

  it('should leave Vue components alone, because the scan does not see the rewritten code', async () => {
    const root = createFixture('dev-vue', 'dev-vite-7-vue');
    const esToolkit = await loadPlugin('vite');

    const result = await loadWithDevServer(vite7 as any, root, '/src/main.js', { plugins: [vue(), esToolkit()] });

    expectNoReload(result);
    expect(result.scanned).toEqual(['es-toolkit', 'lodash', 'vue']);
  });
});
