import { describe, expect, it } from 'vitest';
import * as vite from 'vite';
import * as vite7 from 'vite-7';
import vue from '@vitejs/plugin-vue';
import { loadPlugin } from '../helpers/bundlers.ts';
import { type DevResult, loadWithDevServer } from '../helpers/dev-server.ts';
import { createFixture } from '../helpers/fixture.ts';

const esToolkit = await loadPlugin('vite');

const SUBPATHS = [
  'es-toolkit/array/chunk',
  'es-toolkit/compat/isEqual',
  'es-toolkit/function/debounce',
  'es-toolkit/function/throttle',
  'es-toolkit/math/range',
  'es-toolkit/math/sum',
];

function expectNoReload({ discovered, failures, logs }: DevResult): void {
  expect(discovered).toEqual([]);
  expect(failures).toEqual([]);
  expect(logs.filter(log => /optimized|reloading/i.test(log))).toEqual([]);
}

function expectOriginalLodash({ modules }: DevResult): void {
  const main = modules.get('/src/main.js')!;

  expect(main).toContain('_.map(');
  expect(main).not.toContain('es-toolkit_compat_map');
  expect(main).not.toContain('es-toolkit_compat_get');
}

describe('the dev server of Vite 8', () => {
  it('finds the subpaths in the first scan, and does not replace Lodash', async () => {
    const root = createFixture('dev', 'dev-vite-8');
    const result = await loadWithDevServer(vite, root, '/src/main.js', { plugins: [esToolkit()] });

    expectNoReload(result);
    expectOriginalLodash(result);
    expect(result.scanned).toEqual([...SUBPATHS, 'fake-cjs-dep', 'lodash', 'lodash/get']);
  });

  it('would reload the page without the optimizer settings', async () => {
    const root = createFixture('dev', 'dev-vite-8-control');
    const plugins = esToolkit().map(plugin => ({ ...plugin, config: undefined }));
    const result = await loadWithDevServer(vite, root, '/src/main.js', { plugins });

    expect(result.discovered.sort()).toEqual(SUBPATHS);
    expect(result.logs.join('\n')).toContain('optimized dependencies changed. reloading');
  });

  it('keeps the optimizer plugins of the user', async () => {
    const root = createFixture('dev', 'dev-vite-8-merge');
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

  it('does nothing when `subpathImports` is off', async () => {
    const root = createFixture('dev', 'dev-vite-8-off');
    const plugins = [esToolkit({ subpathImports: false })];
    const result = await loadWithDevServer(vite, root, '/src/main.js', { plugins });

    expectNoReload(result);
    expectOriginalLodash(result);
    expect(result.scanned).toEqual([
      'es-toolkit',
      'es-toolkit/compat',
      'es-toolkit/math',
      'fake-cjs-dep',
      'lodash',
      'lodash/get',
    ]);
  });

  it('finds the subpaths in Vue components', async () => {
    const root = createFixture('dev-vue', 'dev-vite-8-vue');
    const result = await loadWithDevServer(vite, root, '/src/main.js', { plugins: [vue(), esToolkit()] });

    expectNoReload(result);
    // Vite adds `import 'es-toolkit'` to the script of a component when it scans, so it also finds the root.
    expect(result.scanned).toEqual(['es-toolkit', 'es-toolkit/array/chunk', 'lodash', 'vue']);
    expect(result.modules.get('/src/App.vue')).toContain('es-toolkit_array_chunk');
  });
});

describe('the dev server of Vite 7', () => {
  it('finds the subpaths in the first scan, and does not replace Lodash', async () => {
    const root = createFixture('dev', 'dev-vite-7');
    const plugins = [esToolkit()] as unknown as vite7.PluginOption[];
    const result = await loadWithDevServer(vite7 as never, root, '/src/main.js', { plugins } as never);

    expectNoReload(result);
    expectOriginalLodash(result);
    expect(result.scanned).toEqual([...SUBPATHS, 'fake-cjs-dep', 'lodash', 'lodash/get']);
  });

  it('leaves Vue components alone, because the scan does not see the rewritten code', async () => {
    const root = createFixture('dev-vue', 'dev-vite-7-vue');
    const plugins = [vue(), esToolkit()] as unknown as vite7.PluginOption[];
    const result = await loadWithDevServer(vite7 as never, root, '/src/main.js', { plugins } as never);

    expectNoReload(result);
    expect(result.scanned).toEqual(['es-toolkit', 'lodash', 'vue']);
  });
});
