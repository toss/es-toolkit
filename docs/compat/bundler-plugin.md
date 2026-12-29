---
description: Replace Lodash with es-toolkit/compat at build time, including the Lodash inside your dependencies
---

# Replacing Lodash with the Bundler Plugin

`@es-toolkit/unplugin` replaces Lodash with `es-toolkit/compat` at build time. It also replaces the Lodash inside your dependencies, and you do not have to change your source code.

```diff
- import { isEqual } from 'lodash';
+ import isEqual from 'es-toolkit/compat/isEqual';
```

Use `@es-toolkit/unplugin` in these cases.

- **A dependency uses Lodash.** You cannot change the imports of a package in `node_modules`, such as a chart library. The plugin removes Lodash from the bundle anyway.
- **Your codebase is too large to change at once.** You can ship `es-toolkit/compat` first, and change the imports over time.

For the code that you write, we recommend changing the import path yourself when you can. Then the code that you read is the code that runs, in every environment. See [Migration flow](/compat/intro#migration-flow).

## Setup

Install the plugin and add it to the config of your bundler. See [Bundler Plugin](/bundler-plugin#installation) for the setup of each bundler.

```js
// vite.config.js

import { defineConfig } from 'vite';
import esToolkit from '@es-toolkit/unplugin/vite';

export default defineConfig({
  plugins: [esToolkit()],
});
```

You can leave some files or functions in Lodash with `exclude` of `transform.replaceLodash`. See [Options](/bundler-plugin#options) for all options.

```js
esToolkit({
  transform: {
    replaceLodash: {
      exclude: {
        files: [/node_modules\/some-package/],
        functionNames: ['cloneDeep'],
      },
    },
  },
});
```

## What it rewrites

The plugin rewrites `lodash`, `lodash-es`, and packages for one function such as `lodash.isequal`. Each function is imported from its own entry point, so that `require()` does not bundle all of `es-toolkit/compat`.

| Before                                      | After                                                            |
| ------------------------------------------- | ---------------------------------------------------------------- |
| `import { isEqual } from 'lodash'`          | `import isEqual from 'es-toolkit/compat/isEqual'`                |
| `import isEqual from 'lodash/isEqual'`      | `import isEqual from 'es-toolkit/compat/isEqual'`                |
| `import isEqual from 'lodash.isequal'`      | `import isEqual from 'es-toolkit/compat/isEqual'`                |
| `const { isEqual } = require('lodash')`     | `const isEqual = require('es-toolkit/compat/isEqual')`           |
| `const isEqual = require('lodash/isEqual')` | `const isEqual = require('es-toolkit/compat/isEqual')`           |
| `export { isEqual } from 'lodash'`          | `export { default as isEqual } from 'es-toolkit/compat/isEqual'` |

### The `_` object

How `import _ from 'lodash'`, `import * as _ from 'lodash'`, and `const _ = require('lodash')` are rewritten depends on how the file uses `_`.

| Usage                                               | Result                                                             |
| --------------------------------------------------- | ------------------------------------------------------------------ |
| `_.isEqual(a, b)`                                   | `isEqual` is imported from `es-toolkit/compat/isEqual`             |
| `_.partial(fn, _, 2)`                               | `_` becomes `partial.placeholder`                                  |
| `fn(_)`, `_[name]`, `{ ..._ }`                      | `_` is imported from `es-toolkit/compat`                           |
| `_(array)`, `_.chain(array)`, `_.sortedUniq(array)` | `_` stays in Lodash, since `es-toolkit/compat` does not support it |

When `_` is used as a value, as in `fn(_)`, the plugin cannot know which functions are used. All of `es-toolkit/compat` is bundled for that file, and functions that `es-toolkit/compat` does not have are `undefined`. The plugin lists these files as a warning.

### Unsupported functions

When a file imports both supported and unsupported functions, only the unsupported ones stay in Lodash.

```diff
- import { sortedUniq, uniq } from 'lodash';
+ import uniq from 'es-toolkit/compat/uniq';
+ import { sortedUniq } from 'lodash';
```

The plugin shows a warning with the files and the code that still need Lodash.

```
[@es-toolkit/unplugin] Lodash stays in the bundle, because es-toolkit/compat cannot replace this code:
  src/index.js: _.chain, sortedUniq
```

esbuild does not print this warning. Read it from `result.warnings`, or use `checks.unsupportedLodash: 'error'`.

## Effect

This is the size of an app that uses 10 Lodash functions, minified and gzipped, without the plugin and with it.

| Bundler         | `import _ from 'lodash'` | `import { get } from 'lodash-es'` | `require('lodash/get')` in a dependency |
| --------------- | ------------------------ | --------------------------------- | --------------------------------------- |
| Vite 8.4.6      | 24.9 kB → 6.0 kB         | 8.6 kB → 6.0 kB                   | 10.2 kB → 7.7 kB                        |
| Rollup 5.2.1    | 25.4 kB → 6.1 kB         | 8.5 kB → 6.1 kB                   | 13.1 kB → 9.4 kB                        |
| Rolldown 1.6.0  | 25.1 kB → 6.0 kB         | 8.6 kB → 6.0 kB                   | 10.3 kB → 7.8 kB                        |
| webpack 5.114.4 | 25.0 kB → 6.0 kB         | 8.9 kB → 6.0 kB                   | 10.7 kB → 7.8 kB                        |
| Rspack 2.3.7    | 25.3 kB → 6.1 kB         | 8.7 kB → 6.1 kB                   | 10.7 kB → 8.0 kB                        |
| esbuild 0.28.2  | 26.9 kB → 6.3 kB         | 10.9 kB → 6.3 kB                  | 14.9 kB → 9.1 kB                        |

If any code still needs Lodash, both libraries are in the bundle, and it can get larger than before. [Check the result](#checking-the-result) before you deploy.

::: details How we measured

- The functions are `get`, `set`, `merge`, `debounce`, `isEqual`, `cloneDeep`, `groupBy`, `pick`, `omit`, and `orderBy`.
- `es-toolkit` 1.54.0, `lodash` 4.18.1, `lodash-es` 4.18.1, and Node.js 24.13.0.
- Production builds, minified with the default minifier of each bundler. Rollup used `@rollup/plugin-terser`.
- 1 kB is 1,000 bytes.

:::

## Limitations

### Code that stays in Lodash

`es-toolkit/compat` cannot replace this code. It keeps using Lodash, and the plugin reports it.

- Method chaining, as in `_(array)` and `_.chain(array)`.
- `mixin`, `noConflict`, `runInContext`, `sortedUniq`, `sortedUniqBy`, `tap`, and `thru`.
- `lodash/fp`, and internal modules such as `lodash/_baseGet`.
- `export * from 'lodash'`, `import('lodash')`, and `require('lodash')` in a place where its use is unknown, as in `factory(require('lodash'))`.

### Differences between Lodash and `es-toolkit/compat`

Some behaviors of Lodash are [out of scope for `es-toolkit/compat`](/compat/intro#design-principles). If a dependency relies on them, leave it in Lodash with `exclude.files` of `transform.replaceLodash`.

### The dev server of Vite and Vitest

The dev server of Vite runs Lodash as it is, and so does Vitest. Lodash is only replaced in `vite build`, so check the result of a build before you deploy.

### A function may be bundled twice

If a function is loaded with `import` in one place and with `require()` in another, the bundle has two copies of it. The same happens when you use `lodash` and `lodash-es` together.

### Strict package managers

`es-toolkit` has to be found from the packages that use Lodash. In a strict installation, such as Yarn Plug'n'Play with `pnpFallbackMode: none`, the build fails since those packages do not depend on `es-toolkit`.

## Checking the result

To make sure that Lodash is gone from the bundle, set `checks.unsupportedLodash` to `'error'`. The build fails if any code still needs Lodash.

```js
esToolkit({ checks: { unsupportedLodash: 'error' } });
```

It does not report the files and functions that you left in Lodash with `include` and `exclude`.
