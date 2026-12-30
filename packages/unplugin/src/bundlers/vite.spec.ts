import { describe, expect, it } from 'vitest';
import path from 'node:path';
import * as vite from 'vite';
import * as vite7 from 'vite-7';
import vue from '@vitejs/plugin-vue';
import { buildWithVite } from './builders/buildWithVite.ts';
import { loadPlugin } from './utils/loadPlugin.ts';
import { loadWithDevServer } from './utils/loadWithDevServer.ts';
import { LODASH_MARK } from '../constants/marks.ts';
import { createFixture } from '../utils/createFixture.ts';
import { readScripts } from '../utils/readScripts.ts';

const SUBPATHS = [
  'es-toolkit/array/chunk',
  'es-toolkit/compat/isEqual',
  'es-toolkit/function/debounce',
  'es-toolkit/function/throttle',
  'es-toolkit/math/range',
  'es-toolkit/math/sum',
];

const CONFIG = { logLevel: 'silent', configFile: false, build: { minify: false, outDir: 'out' } } as const;

describe('vite', () => {
  it('should replace Lodash and rewrite es-toolkit imports without changing the result, and map the code to its source', async () => {
    await using fixture = await createFixture('app');

    const original = await buildWithVite({ root: fixture.root, entry: 'src/main.js', options: false });
    const replaced = await buildWithVite({
      root: fixture.root,
      entry: 'src/main.js',
      options: { transform: { modularizeImports: true } },
    });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveNoLodash();
    expect(replaced).toHaveSourceMap();
  });

  it('should use the default object of es-toolkit/compat when `_` is a value', async () => {
    await using fixture = await createFixture('app');

    const original = await buildWithVite({ root: fixture.root, entry: 'src/value.js', options: false });
    const replaced = await buildWithVite({ root: fixture.root, entry: 'src/value.js', options: {} });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveCompatObject();
  });

  it('should keep Lodash for unsupported functions, and report them', async () => {
    await using fixture = await createFixture('app');

    const original = await buildWithVite({ root: fixture.root, entry: 'src/kept.js', options: false });
    const replaced = await buildWithVite({ root: fixture.root, entry: 'src/kept.js', options: {} });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveKeptLodash();
  });

  it('should fail the build with `checks.unsupportedLodash: "error"` when Lodash stays', async () => {
    await using fixture = await createFixture('app');

    const build = buildWithVite({
      root: fixture.root,
      entry: 'src/kept.js',
      options: { checks: { unsupportedLodash: 'error' } },
    });

    await expect(build).rejects.toThrow();
  });

  it('should not fail the build with `checks.unsupportedLodash: "error"` when all of Lodash is replaced', async () => {
    await using fixture = await createFixture('app');

    const build = buildWithVite({
      root: fixture.root,
      entry: 'src/main.js',
      options: { checks: { unsupportedLodash: 'error' } },
    });

    await expect(build).resolves.toBeDefined();
  });
});

describe('the dev server of Vite 8', () => {
  it('should find the subpaths in the first scan, and not replace Lodash', async () => {
    await using fixture = await createFixture('dev');
    const esToolkit = await loadPlugin('vite');

    const result = await loadWithDevServer(vite, fixture.root, '/src/main.js', {
      plugins: [esToolkit({ transform: { modularizeImports: true } })],
    });

    expect(result).toHaveNoReload();
    expect(result.modules).toHaveOriginalLodash();
    expect(result.scanned).toEqual([...SUBPATHS, 'fake-cjs-dep', 'lodash', 'lodash/get']);
  });

  it('should reload the page without the optimizer settings', async () => {
    await using fixture = await createFixture('dev');
    const esToolkit = await loadPlugin('vite');
    const plugins = esToolkit({ transform: { modularizeImports: true } }).map(plugin => ({
      ...plugin,
      config: undefined,
    }));

    const result = await loadWithDevServer(vite, fixture.root, '/src/main.js', { plugins });

    expect(result.discovered).toEqual(SUBPATHS);
    expect(result.logs.join('\n')).toContain('optimized dependencies changed. reloading');
  });

  it('should keep the optimizer plugins of the user', async () => {
    await using fixture = await createFixture('dev');
    const esToolkit = await loadPlugin('vite');
    const seen: string[] = [];

    const result = await loadWithDevServer(vite, fixture.root, '/src/main.js', {
      plugins: [esToolkit({ transform: { modularizeImports: true } })],
      optimizeDeps: {
        include: ['lodash/set'],
        rolldownOptions: { plugins: [{ name: 'user', transform: (_, id) => void seen.push(id) }] },
      },
    });

    expect(result).toHaveNoReload();
    expect(result.scanned).toEqual([...SUBPATHS, 'fake-cjs-dep', 'lodash', 'lodash/get', 'lodash/set']);
    expect(seen.some(id => id.endsWith('/src/main.js'))).toBe(true);
  });

  it('should do nothing by default', async () => {
    await using fixture = await createFixture('dev');
    const esToolkit = await loadPlugin('vite');

    const result = await loadWithDevServer(vite, fixture.root, '/src/main.js', {
      plugins: [esToolkit()],
    });

    expect(result).toHaveNoReload();
    expect(result.modules).toHaveOriginalLodash();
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
    await using fixture = await createFixture('dev-vue');
    const esToolkit = await loadPlugin('vite');

    const result = await loadWithDevServer(vite, fixture.root, '/src/main.js', {
      plugins: [vue(), esToolkit({ transform: { modularizeImports: true } })],
    });

    expect(result).toHaveNoReload();
    // Vite adds `import 'es-toolkit'` to the script of a component when it scans, so it also finds the root.
    expect(result.scanned).toEqual(['es-toolkit', 'es-toolkit/array/chunk', 'lodash', 'vue']);
    expect(result.modules.get('/src/App.vue')).toContain('es-toolkit_array_chunk');
  });
});

describe('the dev server of Vite 7', () => {
  it('should find the subpaths in the first scan, and not replace Lodash', async () => {
    await using fixture = await createFixture('dev');
    const esToolkit = await loadPlugin('vite');

    const result = await loadWithDevServer(vite7 as any, fixture.root, '/src/main.js', {
      plugins: [esToolkit({ transform: { modularizeImports: true } })],
    });

    expect(result).toHaveNoReload();
    expect(result.modules).toHaveOriginalLodash();
    expect(result.scanned).toEqual([...SUBPATHS, 'fake-cjs-dep', 'lodash', 'lodash/get']);
  });

  it('should leave Vue components alone, because the scan does not see the rewritten code', async () => {
    await using fixture = await createFixture('dev-vue');
    const esToolkit = await loadPlugin('vite');

    const result = await loadWithDevServer(vite7 as any, fixture.root, '/src/main.js', {
      plugins: [vue(), esToolkit({ transform: { modularizeImports: true } })],
    });

    expect(result).toHaveNoReload();
    expect(result.scanned).toEqual(['es-toolkit', 'lodash', 'vue']);
  });
});

describe('vite build with Vue components', () => {
  it('should replace Lodash', async () => {
    await using fixture = await createFixture('dev-vue');
    const esToolkit = await loadPlugin('vite');

    await vite.build({ ...CONFIG, root: fixture.root, plugins: [vue()] });
    expect(readScripts(path.join(fixture.root, 'out'))).toContain(LODASH_MARK);

    await vite.build({
      ...CONFIG,
      root: fixture.root,
      plugins: [vue(), esToolkit({ checks: { unsupportedLodash: 'error' } })],
    });
    expect(readScripts(path.join(fixture.root, 'out'))).not.toContain(LODASH_MARK);
  });

  it('should replace Lodash in Vite 7', async () => {
    await using fixture = await createFixture('dev-vue');
    const esToolkit = await loadPlugin('vite');
    const plugins = [vue(), esToolkit({ checks: { unsupportedLodash: 'error' } })] as any[];

    await vite7.build({ ...CONFIG, root: fixture.root, plugins });

    expect(readScripts(path.join(fixture.root, 'out'))).not.toContain(LODASH_MARK);
  });

  it('should explain the order of plugins when a component is not compiled', async () => {
    await using fixture = await createFixture('dev-vue');
    const esToolkit = await loadPlugin('vite');

    const build = vite.build({
      ...CONFIG,
      root: fixture.root,
      plugins: [esToolkit({ checks: { unsupportedLodash: 'error' } }), vue()],
    });

    await expect(build).rejects.toThrow('put this plugin after the one that compiles it');
  });
});
