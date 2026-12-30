---
description: 在构建时将 Lodash 替换为 es-toolkit/compat，并可选择将 es-toolkit 的导入改写为按函数划分的路径
---

# 打包工具插件

如果要优化使用 `es-toolkit` 或 `lodash` 的项目的构建结果，请使用 `@es-toolkit/unplugin` 打包工具插件。

## 安装 {#installation}

将插件作为开发依赖，与 `es-toolkit` 一起安装。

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

插件需要 `es-toolkit` 1.54.0 或更高版本。打包工具需要在 Node.js 20.19 及以上，或 22.12 及以上版本中运行。

## 功能

### 1. 从整个项目中移除 Lodash

`es-toolkit/compat` [与 Lodash 行为相同，而且更小、更快](/zh_hans/compat/intro)。因此，你可能希望将整个项目从 Lodash 迁移到 `es-toolkit`。

但是，即使你自己的代码已全部迁移到 `es-toolkit/compat`，只要依赖包使用了 Lodash，构建结果中就仍会保留 Lodash。例如：

```js
// src/index.js (你的代码)
import { chunk } from 'es-toolkit/compat';
import { Chart } from 'some-chart';

// node_modules/some-chart/index.js (依赖包)
const isEqual = require('lodash/isEqual');
```

使用 `@es-toolkit/unplugin`，依赖包所使用的 Lodash 也可以替换为 `es-toolkit/compat`。它会在构建时自动改写导入 `lodash` 的代码。

```diff
// node_modules/some-chart/index.js
- const isEqual = require('lodash/isEqual');
+ const isEqual = require('es-toolkit/compat/isEqual');
```

### 2. 在库中避免引用桶文件 {#modularize-imports}

开发库时，你也可以使用 `es-toolkit` 提供的小巧、快速的函数。通常，导入语句会这样写。

```typescript
import { sum } from 'es-toolkit';
```

这样会通过重新导出 `es-toolkit` 所有函数的桶文件（barrel file）来导入函数。因此，使用该库的应用可能需要查找许多不必要的文件。

启用 `transform.modularizeImports` 选项后，插件会在构建库时将导入语句改写为如下形式。这样，应用只需查找真正需要的文件。

```typescript
import { sum } from 'es-toolkit/math/sum';
```

具体来说，插件会改写从 `es-toolkit`、`es-toolkit/array` 等分类以及 `es-toolkit/compat` 的导入。它只适用于你的代码，不会改写 `node_modules`。

| 改写前                                        | 改写后                                                |
| --------------------------------------------- | ----------------------------------------------------- |
| `import { chunk } from 'es-toolkit'`          | `import { chunk } from 'es-toolkit/array/chunk'`      |
| `import { sum } from 'es-toolkit/math'`       | `import { sum } from 'es-toolkit/math/sum'`           |
| `import { isEqual } from 'es-toolkit/compat'` | `import isEqual from 'es-toolkit/compat/isEqual'`     |
| `import * as toolkit from 'es-toolkit'`       | `toolkit.chunk` 等成员分别从各自的入口点导入          |
| `const { chunk } = require('es-toolkit')`     | `const { chunk } = require('es-toolkit/array/chunk')` |
| `export { chunk } from 'es-toolkit'`          | `export { chunk } from 'es-toolkit/array/chunk'`      |

类型不会进入打包结果，因此保留在原来的路径。

以下导入不会被改写，其行为与没有插件时相同。

- 将对象作为值使用，例如 `import * as toolkit from 'es-toolkit'` 之后使用 `fn(toolkit)`
- `export * from 'es-toolkit'` 和 `import('es-toolkit')`
- `es-toolkit/fp`、`es-toolkit/server`、`es-toolkit/query-string` 和 `es-toolkit/types`

::: info
改写导入语句可能会让构建时间略微增加，因此 `transform.modularizeImports` 默认为 `false`。请在发布库时启用它。

```js
esToolkit({ transform: { modularizeImports: true } });
```

:::

## 配置

每个打包工具都有各自的入口点。请将插件添加到你所用打包工具的配置中。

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
  // 现有的 Next.js 配置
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

如果你编写 Vue、Svelte 或 Astro 组件，请将 `esToolkit()` 放在编译组件的插件之后，例如 `plugins: [vue(), esToolkit()]`。

开发服务器不会替换 Lodash。请参见[替换 Lodash 时的限制](/zh_hans/compat/bundler-plugin#limitations)。

### Next.js

`withEsToolkit()` 会为 `next build` 和 `next dev` 同时配置 Turbopack 和 webpack。使用 Turbopack 需要 Next.js 16 或更高版本。

插件的[选项](#options)通过第二个参数传入。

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

请将 `esToolkit()` 放在 `commonjs()` 之前。`commonjs()` 会改写 `require()` 调用，之后插件就无法找到它们。

## 选项 {#options}

```js
esToolkit({
  transform: { replaceLodash: true, modularizeImports: false },
  checks: { unsupportedLodash: 'warn' },
});
```

- `transform.replaceLodash`（`boolean | object`）：是否将 Lodash 替换为 `es-toolkit/compat`。默认为 `true`，适用于所有文件，也包括 `node_modules` 中的文件。
- `transform.modularizeImports`（`boolean | object`）：是否将 `es-toolkit` 的导入改写为按函数划分的路径。默认为 `false`。启用后只适用于你的代码，不会改写 `node_modules`。
- `checks.unsupportedLodash`（`'warn' | 'error' | 'ignore'`）：仍有代码需要 Lodash 时的处理方式。`'warn'` 列出这些代码，`'error'` 使构建失败，`'ignore'` 不做任何处理。默认为 `'warn'`。

向 `transform` 的各个选项传入对象而不是 `true`，可以指定其适用范围。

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

- `include.files`（`Array<string | RegExp>`）：适用的文件。默认包含所有文件。
- `exclude.files`（`Array<string | RegExp>`）：不适用的文件。优先于 `include.files`。对于 `modularizeImports`，默认为 `[/\/node_modules\//]`。
- `exclude.functionNames`（`string[]`）：不改写导入、保持原样的函数。默认为 `[]`。

`files` 中的字符串是 glob 模式。相对路径以运行打包工具的目录为基准。

## 注意事项

- `_.chain` 等 `es-toolkit/compat` 不支持的代码会保留为 Lodash，插件会通过警告提示你。详情请参见[使用打包工具插件替换 Lodash](/zh_hans/compat/bundler-plugin)。
- 如果在不打包 `es-toolkit` 的库中启用 `transform.modularizeImports`，请将 Vite、Rollup 或 Rolldown 的 `external` 设置为 `/^es-toolkit/`，使其也能匹配改写后的路径。使用该库的应用也需要 `es-toolkit` 1.54.0 或更高版本。
- 如果依赖包单独安装了与项目不同的 `es-toolkit`，则不会替换该依赖包中的 Lodash，插件会通过警告提示你，因为旧版本可能没有 `es-toolkit/compat/isEqual` 这样按函数划分的路径。
