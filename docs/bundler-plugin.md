---
description: Replace Lodash with es-toolkit/compat at build time, and optionally rewrite es-toolkit imports to per-function entry points
---

# Bundler Plugin

Use the `@es-toolkit/unplugin` bundler plugin to optimize the build output of a project that uses `es-toolkit` or `lodash`.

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

The plugin needs `es-toolkit` 1.54.0 or later. The bundler has to run on Node.js 20.19 or later, or 22.12 or later.

## Features

### 1. Removing Lodash from the whole project

`es-toolkit/compat` [behaves the same as Lodash, and is smaller and faster](/compat/intro). You may want to move your whole project from Lodash to `es-toolkit`.

However, even if you move all of your own code to `es-toolkit/compat`, Lodash stays in the build output when a dependency uses it. For example:

```js
// src/index.js (your code)
import { chunk } from 'es-toolkit/compat';
import { Chart } from 'some-chart';

// node_modules/some-chart/index.js (a dependency)
const isEqual = require('lodash/isEqual');
```

With `@es-toolkit/unplugin`, you can also replace the Lodash that your dependencies use. It rewrites the code that imports `lodash` to `es-toolkit/compat` at build time.

```diff
// node_modules/some-chart/index.js
- const isEqual = require('lodash/isEqual');
+ const isEqual = require('es-toolkit/compat/isEqual');
```

### 2. Avoiding the barrel file in libraries {#modularize-imports}

You can also use the small and fast functions of `es-toolkit` when you build a library. You would usually write the import like this.

```typescript
import { sum } from 'es-toolkit';
```

This imports the function through the barrel file, which re-exports every function of `es-toolkit`. The apps that use your library may have to go through many files that they do not need.

If you turn on the `transform.modularizeImports` option, the plugin rewrites the import like this when you build the library. Then the apps only go through the files that they need.

```typescript
import { sum } from 'es-toolkit/math/sum';
```

The plugin rewrites imports from `es-toolkit`, its categories such as `es-toolkit/array`, and `es-toolkit/compat`. It does so in your code, and not in `node_modules`.

| Before                                        | After                                                                      |
| --------------------------------------------- | -------------------------------------------------------------------------- |
| `import { chunk } from 'es-toolkit'`          | `import { chunk } from 'es-toolkit/array/chunk'`                           |
| `import { sum } from 'es-toolkit/math'`       | `import { sum } from 'es-toolkit/math/sum'`                                |
| `import { isEqual } from 'es-toolkit/compat'` | `import isEqual from 'es-toolkit/compat/isEqual'`                          |
| `import * as toolkit from 'es-toolkit'`       | `toolkit.chunk` and other members are imported from their own entry points |
| `const { chunk } = require('es-toolkit')`     | `const { chunk } = require('es-toolkit/array/chunk')`                      |
| `export { chunk } from 'es-toolkit'`          | `export { chunk } from 'es-toolkit/array/chunk'`                           |

Types stay at the original path, since they are not in the bundle.

These imports are not rewritten. They work as they do without the plugin.

- An object that is used as a value, as in `import * as toolkit from 'es-toolkit'` with `fn(toolkit)`.
- `export * from 'es-toolkit'` and `import('es-toolkit')`.
- `es-toolkit/fp`, `es-toolkit/server`, `es-toolkit/query-string`, and `es-toolkit/types`.

::: info
`transform.modularizeImports` is `false` by default, since rewriting the imports can make the build a little slower. Turn it on when you publish a library.

```js
esToolkit({ transform: { modularizeImports: true } });
```

:::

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
  { checks: { unsupportedLodash: 'error' } }
);
```

### Rollup

Put `esToolkit()` before `commonjs()`. `commonjs()` rewrites `require()` calls, and the plugin cannot find them after that.

## Options

```js
esToolkit({
  transform: { replaceLodash: true, modularizeImports: false },
  checks: { unsupportedLodash: 'warn' },
});
```

- `transform.replaceLodash` (`boolean | object`): Whether to replace Lodash with `es-toolkit/compat`. Defaults to `true`. It applies to all files, and so to the ones in `node_modules`.
- `transform.modularizeImports` (`boolean | object`): Whether to rewrite `es-toolkit` imports to per-function entry points. Defaults to `false`. It applies to your code, and not to `node_modules`.
- `checks.unsupportedLodash` (`'warn' | 'error' | 'ignore'`): What to do when some code still needs Lodash. `'warn'` lists the code, `'error'` fails the build, and `'ignore'` does nothing. Defaults to `'warn'`.

Pass an object instead of `true` to an option of `transform` to set where it applies.

```js
esToolkit({
  transform: {
    replaceLodash: {
      exclude: {
        files: ['src/legacy/**', /node_modules\/some-package/],
        functionNames: ['cloneDeep'],
      },
    },
    modularizeImports: {
      include: { files: ['src/**'] },
    },
  },
});
```

- `include.files` (`Array<string | RegExp>`): Files to transform. By default, all files are included.
- `exclude.files` (`Array<string | RegExp>`): Files that are not transformed. It takes precedence over `include.files`. For `modularizeImports`, it defaults to `[/\/node_modules\//]`.
- `exclude.functionNames` (`string[]`): Functions whose imports stay as they are. Defaults to `[]`.

A string in `files` is a glob. If it is relative, it starts from the directory where you run the bundler.

## Caveats

- Code that `es-toolkit/compat` does not support, such as `_.chain`, stays in Lodash, and the plugin warns you about it. See [Replacing Lodash with the Bundler Plugin](/compat/bundler-plugin) for details.
- If you turn on `transform.modularizeImports` in a library that does not bundle `es-toolkit`, set `external` of Vite, Rollup, or Rolldown to `/^es-toolkit/`, so that it also matches the new paths. The apps that use your library also need `es-toolkit` 1.54.0 or later.
- If a dependency has its own copy of `es-toolkit`, it keeps Lodash, and the plugin warns you about it. An older version may not have per-function entry points such as `es-toolkit/compat/isEqual`.
