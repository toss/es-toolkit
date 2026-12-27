---
description: Replace Lodash with es-toolkit/compat at build time, and optionally rewrite es-toolkit imports to per-function entry points
---

# Bundler Plugin

`@es-toolkit/unplugin` is a bundler plugin that replaces Lodash at build time, without changing your source code. `lodash`, `lodash-es`, and `lodash.*` become `es-toolkit/compat`, in your code and in `node_modules`. See [Replacing Lodash](/compat/bundler-plugin) for details.

It can also [rewrite `es-toolkit` imports](#subpath-imports) to per-function entry points. This is off by default.

`es-toolkit` works well without this plugin. Use it when your app or its dependencies use Lodash, or when your code loads `es-toolkit` with `require()`, which bundlers cannot tree-shake well.

## Installation

Install the plugin as a development dependency, next to `es-toolkit`.

::: code-group

```sh [npm]
npm install es-toolkit
npm install --save-dev @es-toolkit/unplugin
```

```sh [pnpm]
pnpm add es-toolkit
pnpm add --save-dev @es-toolkit/unplugin
```

```sh [yarn]
yarn add es-toolkit
yarn add --dev @es-toolkit/unplugin
```

```sh [bun]
bun add es-toolkit
bun add --dev @es-toolkit/unplugin
```

:::

The plugin needs `es-toolkit` 1.54.0 or later. The bundler has to run on Node.js 20.19 or later, or 22.12 or later. This does not change [the environments that your bundle supports](/browser-support).

## Setup

Each bundler has its own entry point. Add the plugin to the config of your bundler.

::: code-group

```js [Vite]
// vite.config.js

import { defineConfig } from 'vite';
import esToolkit from '@es-toolkit/unplugin/vite';

export default defineConfig({
  plugins: [esToolkit()],
});
```

```js [Next.js]
// next.config.mjs

import { withEsToolkit } from '@es-toolkit/unplugin/next';

export default withEsToolkit({
  // Your Next.js config
});
```

```js [webpack]
// webpack.config.mjs

import esToolkit from '@es-toolkit/unplugin/webpack';

export default {
  entry: './src/index.js',
  plugins: [esToolkit()],
};
```

```js [Rspack]
// rspack.config.mjs

import esToolkit from '@es-toolkit/unplugin/rspack';

export default {
  entry: './src/index.js',
  plugins: [esToolkit()],
};
```

```js [Rsbuild]
// rsbuild.config.mjs

import esToolkit from '@es-toolkit/unplugin/rsbuild';
import { defineConfig } from '@rsbuild/core';

export default defineConfig({
  plugins: [esToolkit()],
});
```

```js [Rollup]
// rollup.config.mjs

import esToolkit from '@es-toolkit/unplugin/rollup';
import commonjs from '@rollup/plugin-commonjs';
import nodeResolve from '@rollup/plugin-node-resolve';

export default {
  input: 'src/index.js',
  output: { dir: 'dist' },
  plugins: [esToolkit(), nodeResolve(), commonjs()],
};
```

```js [Rolldown]
// rolldown.config.mjs

import { defineConfig } from 'rolldown';
import esToolkit from '@es-toolkit/unplugin/rolldown';

export default defineConfig({
  input: 'src/index.js',
  plugins: [esToolkit()],
});
```

```js [esbuild]
// build.mjs

import { build } from 'esbuild';
import esToolkit from '@es-toolkit/unplugin/esbuild';

await build({
  entryPoints: ['src/index.js'],
  bundle: true,
  outdir: 'dist',
  plugins: [esToolkit()],
});
```

```js [Bun]
// build.mjs

import esToolkit from '@es-toolkit/unplugin/bun';

await Bun.build({
  entrypoints: ['src/index.js'],
  outdir: 'dist',
  plugins: [esToolkit()],
});
```

```js [Farm]
// farm.config.mjs

import esToolkit from '@es-toolkit/unplugin/farm';
import { defineConfig } from '@farmfe/core';

export default defineConfig({
  plugins: [esToolkit()],
});
```

:::

### Vite

If you write Vue, Svelte, or Astro components, put `esToolkit()` after the plugin that compiles them, as in `plugins: [vue(), esToolkit()]`.

The dev server does not replace Lodash. See [the limitations of replacing Lodash](/compat/bundler-plugin#limitations).

### Next.js

`withEsToolkit()` sets up both Turbopack and webpack, for `next build` and `next dev`. Turbopack needs Next.js 16 or later.

Pass the [options](#options) of the plugin as the second argument.

```js
// next.config.mjs

import { withEsToolkit } from '@es-toolkit/unplugin/next';

export default withEsToolkit(
  {
    reactStrictMode: true,
  },
  { onUnsupported: 'error' }
);
```

### Rollup

Put `esToolkit()` before `commonjs()`. `commonjs()` rewrites `require()` calls, and the plugin cannot find them after that.

## Rewriting `es-toolkit` imports {#subpath-imports}

Set `subpathImports` to `true` to import each function of `es-toolkit` from its own entry point.

```js
esToolkit({ subpathImports: true });
```

It is off by default, since it makes most builds slower, and the bundle only gets smaller when your code uses `require()`. See [Effect](#effect).

The plugin rewrites imports from `es-toolkit`, its categories such as `es-toolkit/array`, and `es-toolkit/compat`. It only does so in your own code, not in `node_modules`.

| Before                                        | After                                                                 |
| --------------------------------------------- | --------------------------------------------------------------------- |
| `import { chunk } from 'es-toolkit'`          | `import { chunk } from 'es-toolkit/array/chunk'`                      |
| `import { sum } from 'es-toolkit/math'`       | `import { sum } from 'es-toolkit/math/sum'`                           |
| `import { isEqual } from 'es-toolkit/compat'` | `import isEqual from 'es-toolkit/compat/isEqual'`                     |
| `import * as et from 'es-toolkit'`            | `et.chunk` and other members are imported from their own entry points |
| `const { chunk } = require('es-toolkit')`     | `const { chunk } = require('es-toolkit/array/chunk')`                 |
| `export { chunk } from 'es-toolkit'`          | `export { chunk } from 'es-toolkit/array/chunk'`                      |

Types stay at the original path, since they are not in the bundle.

These imports are not rewritten. They work as they do without the plugin.

- An object that is used as a value, as in `import * as et from 'es-toolkit'` with `fn(et)`.
- `export * from 'es-toolkit'` and `import('es-toolkit')`.
- `es-toolkit/fp`, `es-toolkit/server`, `es-toolkit/query-string`, and `es-toolkit/types`.

For the rules of Lodash imports, see [Replacing Lodash](/compat/bundler-plugin#what-it-rewrites).

## Effect {#effect}

This section is about rewriting `es-toolkit` imports with `subpathImports: true`. For Lodash, see [the effect of replacing Lodash](/compat/bundler-plugin#effect).

### Bundle size

The bundle gets smaller when your code uses `require()`. This is the size of an app that loads 10 functions with `const { chunk, ... } = require('es-toolkit')`, minified and gzipped.

| Bundler         | Without the plugin | With the plugin |
| --------------- | ------------------ | --------------- |
| Vite 8.4.6      | 16.7 kB            | 3.5 kB          |
| Rollup 5.2.1    | 19.3 kB            | 3.9 kB          |
| Rolldown 1.6.0  | 16.9 kB            | 3.5 kB          |
| webpack 5.114.4 | 14.6 kB            | 3.4 kB          |
| Rspack 2.3.7    | 17.2 kB            | 3.5 kB          |
| esbuild 0.28.2  | 20.5 kB            | 4.0 kB          |

With `import`, the size is practically the same, since bundlers already remove the functions that you do not use. The difference was 1.1% or less in the apps below.

### Build time

In most cases, the build takes a little longer. Bundlers read fewer files of `es-toolkit`, but the plugin itself has to load and to parse the files that import `es-toolkit`.

This is the build time of an app that imports 10 functions in 1 file, and an app that imports 40 functions across 200 files.

| Bundler         | 1 file, without → with | 200 files, without → with |
| --------------- | ---------------------- | ------------------------- |
| Vite 8.4.6      | 36 ms → 54 ms          | 43 ms → 73 ms             |
| Rollup 5.2.1    | 345 ms → 193 ms        | 599 ms → 747 ms           |
| Rolldown 1.6.0  | 15 ms → 40 ms          | 21 ms → 59 ms             |
| webpack 5.114.4 | 445 ms → 466 ms        | 593 ms → 654 ms           |
| Rspack 2.3.7    | 26 ms → 60 ms          | 38 ms → 102 ms            |
| esbuild 0.28.2  | 26 ms → 49 ms          | 34 ms → 81 ms             |

::: details How we measured

- Apple M1 Max, macOS 27.2.1, Node.js 24.13.0, and `es-toolkit` 1.54.0.
- Each build ran in a new process without a cache. The time is the median of 11 builds after a warm-up. It includes loading the plugin, but not loading the bundler.
- Production builds, minified with the default minifier of each bundler. Rollup used `@rollup/plugin-terser`.
- 1 kB is 1,000 bytes.

:::

## Options

```js
esToolkit({
  subpathImports: false,
  include: { files: ['src/**', '**/node_modules/**'] },
  exclude: {
    files: ['src/legacy/**', /node_modules\/some-package/],
    functionNames: ['cloneDeep'],
  },
  onUnsupported: 'warn',
});
```

- `subpathImports` (`boolean`): Whether to rewrite `es-toolkit` imports to per-function entry points. Defaults to `false`.
- `include.files` (`Array<string | RegExp>`): Files where Lodash is replaced. By default, all files are included, and so are the ones in `node_modules`.
- `exclude.files` (`Array<string | RegExp>`): Files where Lodash is not replaced. It takes precedence over `include.files`.
- `exclude.functionNames` (`string[]`): Lodash functions that stay in Lodash. Defaults to `[]`.
- `onUnsupported` (`'warn' | 'error' | 'ignore'`): What to do when some code still needs Lodash. `'warn'` lists the code, `'error'` fails the build, and `'ignore'` does nothing. Defaults to `'warn'`.

A string in `files` is a glob. If it is relative, it starts from the directory where you run the bundler.

`include` and `exclude` only affect Lodash. They do not change which `es-toolkit` imports are rewritten.

## Limitations

### Mocking `es-toolkit` in Vitest

Vitest uses the plugins in your Vite config. With `subpathImports: true`, your code imports `es-toolkit/array/chunk`, so `vi.mock('es-toolkit')` has no effect.

Turn off `subpathImports` in tests to keep the original imports.

```js
// vite.config.js

import { defineConfig } from 'vite';
import esToolkit from '@es-toolkit/unplugin/vite';

export default defineConfig({
  plugins: [esToolkit({ subpathImports: !process.env.VITEST })],
});
```

### More requests in the dev server of Vite

With `subpathImports: true`, the dev server of Vite serves each entry point as its own file, so the browser sends more requests. In the apps above, the number of requests went from 5 to 15 with 10 functions, and from 205 to 247 with 40 functions.
