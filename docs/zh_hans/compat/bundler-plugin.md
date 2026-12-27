---
description: 在构建时将 Lodash（包括依赖包中的 Lodash）替换为 es-toolkit/compat
---

# 使用打包工具插件替换 Lodash

`@es-toolkit/unplugin` 会在构建时将 Lodash 替换为 `es-toolkit/compat`。它也会替换依赖包中的 Lodash，而且你无需修改源代码。

```diff
- import { isEqual } from 'lodash';
+ import isEqual from 'es-toolkit/compat/isEqual';
```

## 适用场景

- **依赖包使用了 Lodash**：你无法修改 `node_modules` 中的包（例如图表库）的导入。即使如此，插件也能将 Lodash 从打包结果中移除。
- **代码库太大，无法一次改完**：你可以先以 `es-toolkit/compat` 发布，再逐步修改导入。

对于自己编写的代码，我们建议尽可能直接修改导入路径。这样，在任何环境中，你看到的代码就是实际运行的代码。请参见[迁移流程](/zh_hans/compat/intro#迁移流程)。

## 配置

安装插件，并将其添加到打包工具的配置中。各打包工具的配置方法请参见[打包工具插件](/zh_hans/bundler-plugin#installation)。

```js
// vite.config.js

import { defineConfig } from 'vite';
import esToolkit from '@es-toolkit/unplugin/vite';

export default defineConfig({
  plugins: [esToolkit()],
});
```

如果要让部分文件或函数继续使用 Lodash，请使用 `exclude`。所有选项请参见[选项](/zh_hans/bundler-plugin#options)。

```js
esToolkit({
  exclude: {
    files: [/node_modules\/some-package/],
    functionNames: ['cloneDeep'],
  },
});
```

## 改写的代码 {#what-it-rewrites}

插件会改写 `lodash`、`lodash-es`，以及 `lodash.isequal` 这类只包含一个函数的包。每个函数都从各自的入口点导入，因此即使使用 `require()`，也不会打包整个 `es-toolkit/compat`。

| 改写前                                      | 改写后                                                           |
| ------------------------------------------- | ---------------------------------------------------------------- |
| `import { isEqual } from 'lodash'`          | `import isEqual from 'es-toolkit/compat/isEqual'`                |
| `import isEqual from 'lodash/isEqual'`      | `import isEqual from 'es-toolkit/compat/isEqual'`                |
| `import isEqual from 'lodash.isequal'`      | `import isEqual from 'es-toolkit/compat/isEqual'`                |
| `const { isEqual } = require('lodash')`     | `const isEqual = require('es-toolkit/compat/isEqual')`           |
| `const isEqual = require('lodash/isEqual')` | `const isEqual = require('es-toolkit/compat/isEqual')`           |
| `export { isEqual } from 'lodash'`          | `export { default as isEqual } from 'es-toolkit/compat/isEqual'` |

### `_` 对象

`import _ from 'lodash'`、`import * as _ from 'lodash'` 和 `const _ = require('lodash')` 如何改写，取决于文件中 `_` 的用法。

| 用法                                                | 结果                                               |
| --------------------------------------------------- | -------------------------------------------------- |
| `_.isEqual(a, b)`                                   | 从 `es-toolkit/compat/isEqual` 导入 `isEqual`      |
| `_.partial(fn, _, 2)`                               | `_` 变为 `partial.placeholder`                     |
| `fn(_)`, `_[name]`, `{ ..._ }`                      | 从 `es-toolkit/compat` 导入 `_`                    |
| `_(array)`, `_.chain(array)`, `_.sortedUniq(array)` | `es-toolkit/compat` 不支持，因此 `_` 保留为 Lodash |

像 `fn(_)` 这样将 `_` 作为值使用时，插件无法得知会用到哪些函数。因此会为该文件打包整个 `es-toolkit/compat`，并且 `es-toolkit/compat` 中没有的函数为 `undefined`。插件会以警告的形式列出这些文件。

### 不支持的函数

如果一个文件同时导入了支持和不支持的函数，只有不支持的函数会保留在 Lodash 中。

```diff
- import { sortedUniq, uniq } from 'lodash';
+ import uniq from 'es-toolkit/compat/uniq';
+ import { sortedUniq } from 'lodash';
```

插件会以警告的形式显示仍需要 Lodash 的文件和代码。

```
[@es-toolkit/unplugin] Lodash stays in the bundle, because es-toolkit/compat cannot replace this code:
  src/index.js: _.chain, sortedUniq
```

esbuild 不会输出此警告。请从 `result.warnings` 中读取，或使用 `onUnsupported: 'error'`。

## 效果 {#effect}

下表是使用 10 个 Lodash 函数的应用在使用插件前后的体积，经过压缩（minify）和 gzip 处理。

| 打包工具        | `import _ from 'lodash'` | `import { get } from 'lodash-es'` | 依赖包中的 `require('lodash/get')` |
| --------------- | ------------------------ | --------------------------------- | ---------------------------------- |
| Vite 8.4.6      | 24.9 kB → 6.0 kB         | 8.6 kB → 6.0 kB                   | 10.2 kB → 7.7 kB                   |
| Rollup 5.2.1    | 25.4 kB → 6.1 kB         | 8.5 kB → 6.1 kB                   | 13.1 kB → 9.4 kB                   |
| Rolldown 1.6.0  | 25.1 kB → 6.0 kB         | 8.6 kB → 6.0 kB                   | 10.3 kB → 7.8 kB                   |
| webpack 5.114.4 | 25.0 kB → 6.0 kB         | 8.9 kB → 6.0 kB                   | 10.7 kB → 7.8 kB                   |
| Rspack 2.3.7    | 25.3 kB → 6.1 kB         | 8.7 kB → 6.1 kB                   | 10.7 kB → 8.0 kB                   |
| esbuild 0.28.2  | 26.9 kB → 6.3 kB         | 10.9 kB → 6.3 kB                  | 14.9 kB → 9.1 kB                   |

只要还有代码需要 Lodash，两个库就都会进入打包结果，体积可能比之前更大。请在部署前[检查结果](#checking-the-result)。

::: details 测量方法

- 使用的函数为 `get`、`set`、`merge`、`debounce`、`isEqual`、`cloneDeep`、`groupBy`、`pick`、`omit` 和 `orderBy`。
- 测量环境为 `es-toolkit` 1.54.0、`lodash` 4.18.1、`lodash-es` 4.18.1 和 Node.js 24.13.0。
- 均为生产构建，使用各打包工具默认的压缩工具。Rollup 使用 `@rollup/plugin-terser`。
- 1 kB 为 1,000 字节。

:::

## 限制 {#limitations}

### 保留为 Lodash 的代码

以下代码无法替换为 `es-toolkit/compat`。它们会继续使用 Lodash，插件会进行提示。

- 方法链，例如 `_(array)` 和 `_.chain(array)`
- `mixin`、`noConflict`、`runInContext`、`sortedUniq`、`sortedUniqBy`、`tap` 和 `thru`
- `lodash/fp`，以及 `lodash/_baseGet` 等内部模块
- `export * from 'lodash'`、`import('lodash')`，以及用途未知的 `require('lodash')`，例如 `factory(require('lodash'))`

### Lodash 与 `es-toolkit/compat` 的差异

Lodash 的部分行为[不在 `es-toolkit/compat` 的支持范围内](/zh_hans/compat/intro#设计原则)。如果依赖包依赖这些行为，请通过 `exclude.files` 让它继续使用 Lodash。

### Vite 开发服务器和 Vitest

在 Vite 开发服务器和 Vitest 中，Lodash 会原样运行。只有 `vite build` 会替换 Lodash，因此请在部署前检查构建结果。

### 函数可能被打包两次

如果同一个函数在一处通过 `import` 加载，在另一处通过 `require()` 加载，打包结果中会有两份。同时使用 `lodash` 和 `lodash-es` 时也是如此。

### 严格的包管理器

使用 Lodash 的包必须能够找到 `es-toolkit`。在严格的安装方式下，例如 Yarn Plug'n'Play 设置了 `pnpFallbackMode: none` 时，由于这些包没有依赖 `es-toolkit`，构建会失败。

## 检查结果 {#checking-the-result}

要确保 Lodash 已从打包结果中移除，请将 `onUnsupported` 设置为 `'error'`。如果仍有代码需要 Lodash，构建会失败。

```js
esToolkit({ onUnsupported: 'error' });
```

通过 `include` 和 `exclude` 保留在 Lodash 中的文件和函数不会被提示。

你也可以在打包结果中搜索 Lodash 内部的字符串 `__lodash_hash_undefined__`。Lodash 的完整构建以及 `get`、`isEqual` 等函数包含该字符串，但 `chunk` 等小函数不包含。

```sh
grep -rl __lodash_hash_undefined__ dist
```

## 从其他插件迁移

Wojciech Maj 的 [`vite-plugin-es-toolkit`](https://github.com/wojtekmaj/vite-plugin-es-toolkit) 和 D-Sketon 的 [`es-toolkit-webpack-plugin`](https://github.com/D-Sketon/es-toolkit-webpack-plugin) 最先将这个想法带到了 `es-toolkit`。衷心感谢两位作者。

要切换到 `@es-toolkit/unplugin`，请将 `es-toolkit` 更新到 1.54.0 或更高版本，并修改配置。

| 修改前                                                        | 修改后                                          |
| ------------------------------------------------------------- | ----------------------------------------------- |
| `vite-plugin-es-toolkit` 的 `esToolkitPlugin()`               | `@es-toolkit/unplugin/vite` 的 `esToolkit()`    |
| `es-toolkit-webpack-plugin` 的 `new WebpackEsToolkitPlugin()` | `@es-toolkit/unplugin/webpack` 的 `esToolkit()` |
| `es-toolkit-webpack-plugin` 的 `excludes: ['isEqual']`        | `exclude: { functionNames: ['isEqual'] }`       |

结果有以下不同。

- 所有函数都从各自的入口点（例如 `es-toolkit/compat/isEqual`）导入，而不是从 `es-toolkit/compat` 导入。
- 将 `_` 用作占位符的代码（例如 `_.partial(fn, _, 2)`）能够正确运行。
- `vite-plugin-es-toolkit` 在 Vite 开发服务器中也会替换你代码中的 Lodash，而 `@es-toolkit/unplugin` 只在 `vite build` 中替换。
- `es-toolkit` 的导入也会被改写。如需关闭，请将 [`subpathImports`](/zh_hans/bundler-plugin#options) 设置为 `false`。
