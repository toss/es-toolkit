# @es-toolkit/unplugin

A bundler plugin for [es-toolkit](https://es-toolkit.dev). It replaces Lodash at build time. Imports and `require` calls of `lodash`, `lodash-es`, and `lodash.*` become `es-toolkit/compat/{function}`, in your code and in `node_modules`.

It can also rewrite es-toolkit imports to subpaths. This is off by default. See [`transform.modularizeImports`](#transformmodularizeimports).

## Installation

```sh
npm install es-toolkit
npm install --save-dev @es-toolkit/unplugin
```

The plugin needs es-toolkit 1.54.0 or later, and Node.js 20.19 or later, or 22.12 or later, to run the bundler.

## Usage

### Vite

```js
// vite.config.js
import esToolkit from '@es-toolkit/unplugin/vite';

export default {
  plugins: [esToolkit()],
};
```

If you write Vue, Svelte, or Astro components, put `esToolkit()` after the plugin that compiles them, as in `[vue(), esToolkit()]`.

The dev server does not replace Lodash. See [Limitations](#limitations).

### Rollup

```js
import esToolkit from '@es-toolkit/unplugin/rollup';
// rollup.config.js
import commonjs from '@rollup/plugin-commonjs';

export default {
  // Put it before `commonjs()`, which rewrites `require` calls.
  plugins: [esToolkit(), commonjs()],
};
```

### Rolldown

```js
// rolldown.config.js
import esToolkit from '@es-toolkit/unplugin/rolldown';

export default {
  plugins: [esToolkit()],
};
```

### webpack and Rspack

```js
// webpack.config.mjs
import esToolkit from '@es-toolkit/unplugin/webpack'; // or '@es-toolkit/unplugin/rspack'

export default {
  plugins: [esToolkit()],
};
```

### Rsbuild

```js
// rsbuild.config.js
import esToolkit from '@es-toolkit/unplugin/rsbuild';

export default {
  plugins: [esToolkit()],
};
```

### esbuild

```js
import { build } from 'esbuild';
import esToolkit from '@es-toolkit/unplugin/esbuild';

await build({
  entryPoints: ['src/index.js'],
  bundle: true,
  plugins: [esToolkit()],
});
```

### Next.js

```js
// next.config.mjs
import { withEsToolkit } from '@es-toolkit/unplugin/next';

export default withEsToolkit({
  // Your Next.js config
});
```

It sets up both Turbopack and webpack, for `next build` and `next dev`. Turbopack needs Next.js 16 or later. Pass the options of the plugin as the second argument.

### Bun and Farm

Import the plugin from `@es-toolkit/unplugin/bun` or `@es-toolkit/unplugin/farm`, and add it to `plugins`.

## What it rewrites

| Before                                          | After                                                            |
| ----------------------------------------------- | ---------------------------------------------------------------- |
| `import { isEqual } from 'lodash'`              | `import isEqual from 'es-toolkit/compat/isEqual'`                |
| `import _ from 'lodash'` with `_.isEqual(a, b)` | `isEqual` from `es-toolkit/compat/isEqual`                       |
| `import isEqual from 'lodash/isEqual'`          | `import isEqual from 'es-toolkit/compat/isEqual'`                |
| `require('lodash.isequal')`                     | `require('es-toolkit/compat/isEqual')`                           |
| `const { isEqual } = require('lodash')`         | `const isEqual = require('es-toolkit/compat/isEqual')`           |
| `export { isEqual } from 'lodash'`              | `export { default as isEqual } from 'es-toolkit/compat/isEqual'` |
| `_.partial(fn, _, 2)`                           | `partial(fn, partial.placeholder, 2)`                            |
| `fn(_)`, `_[name]`, or `{ ..._ }`               | `_` from `es-toolkit/compat`                                     |

When a file uses `_` as a value, as in `fn(_)`, all of `es-toolkit/compat` is bundled for it. The plugin lists these files at the end of the build.

## Options

```js
esToolkit({
  transform: { replaceLodash: true, modularizeImports: false },
  checks: { unsupportedLodash: 'warn' },
});
```

- `transform.replaceLodash` (`boolean` or an object, defaults to `true`): Whether to replace Lodash with `es-toolkit/compat`. It applies to all files, and so to the ones in `node_modules`.
- `transform.modularizeImports` (`boolean` or an object, defaults to `false`): Whether to rewrite es-toolkit imports to subpaths. It applies to your code, and not to `node_modules`. See [below](#transformmodularizeimports).
- `checks.unsupportedLodash` (`'warn'`, `'error'`, or `'ignore'`, defaults to `'warn'`): What to do when some code still needs Lodash. Use `'error'` to make sure that Lodash is gone from the bundle.

Pass an object instead of `true` to an option of `transform` to set where it applies.

```js
esToolkit({
  transform: {
    replaceLodash: {
      exclude: { files: [/node_modules\/some-package/], functionNames: ['cloneDeep'] },
    },
    modularizeImports: {
      include: { files: ['src/**'] },
    },
  },
});
```

- `include.files` (an array of globs and RegExps): Files to transform. All files are included by default.
- `exclude.files` (an array of globs and RegExps): Files that are not transformed. It takes precedence over `include.files`. For `modularizeImports`, it defaults to `[/\/node_modules\//]`.
- `exclude.functionNames` (`string[]`, defaults to `[]`): Functions whose imports stay as they are.

### `transform.modularizeImports`

With `transform.modularizeImports: true`, the plugin also rewrites es-toolkit imports in your code. Files in `node_modules` are not changed.

| Before                                        | After                                             |
| --------------------------------------------- | ------------------------------------------------- |
| `import { chunk } from 'es-toolkit'`          | `import { chunk } from 'es-toolkit/array/chunk'`  |
| `import { sum } from 'es-toolkit/math'`       | `import { sum } from 'es-toolkit/math/sum'`       |
| `import { isEqual } from 'es-toolkit/compat'` | `import isEqual from 'es-toolkit/compat/isEqual'` |

It is off by default, because bundlers already remove the functions that you do not import, and rewriting the imports takes time in each build. Turn it on if you load es-toolkit with `require`, which bundlers often cannot tree-shake.

## Limitations

This code stays in Lodash, and the plugin reports it:

- Chaining, as in `_(array)` and `_.chain(array)`.
- Functions that `es-toolkit/compat` does not have: `mixin`, `noConflict`, `runInContext`, `sortedUniq`, `sortedUniqBy`, `tap`, and `thru`.
- `lodash/fp`, and internal modules such as `lodash/_baseGet`.
- `export * from 'lodash'`, `import('lodash')`, and `require('lodash')` in places where its use is unknown, as in `factory(require('lodash'))`.

Keep these in mind, too:

- **The dev server of Vite runs Lodash as it is.** Lodash is only replaced in `vite build`, so check the result of a build before you deploy.
- **Do not mock `es-toolkit` by its root path in Vitest** if you turn on `transform.modularizeImports`. Your code imports `es-toolkit/array/chunk`, so `vi.mock('es-toolkit')` has no effect. Set `transform.modularizeImports` to `!process.env.VITEST` to keep the original imports in tests.
- **A function may be bundled twice** if it is imported with `import` in one place and with `require` in another. Lodash and `lodash-es` have the same problem.
- **A package that has its own copy of es-toolkit keeps Lodash.** An older version may not have subpaths such as `es-toolkit/compat/isEqual`. The plugin reports these packages.
- **es-toolkit has to be found from the packages that use Lodash.** Yarn Plug'n'Play and other strict installations may refuse to load `es-toolkit` from a package that does not depend on it.
