---
description: 在构建时将 Lodash 替换为 es-toolkit/compat，并可选择将 es-toolkit 的导入改写为按函数划分的路径
---

# 打包工具插件

`@es-toolkit/unplugin` 是一个打包工具插件。它无需修改源代码，在构建时替换 Lodash。你的代码和 `node_modules` 中的 `lodash`、`lodash-es`、`lodash.*` 会变成 `es-toolkit/compat`。详情请参见[替换 Lodash](/zh_hans/compat/bundler-plugin)。

它还可以[将 `es-toolkit` 的导入改写为按函数划分的路径](#subpath-imports)。此功能默认关闭。

没有这个插件，`es-toolkit` 也能正常使用。当你的应用或依赖包使用 Lodash，或者你的代码通过 `require()` 加载 `es-toolkit`（打包工具很难对其进行 tree-shaking）时，可以使用它。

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

插件需要 `es-toolkit` 1.54.0 或更高版本。打包工具需要在 Node.js 20.19 及以上，或 22.12 及以上版本中运行。这不会改变[打包结果所支持的环境](/zh_hans/browser-support)。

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
  { onUnsupported: 'error' }
);
```

### Rollup

请将 `esToolkit()` 放在 `commonjs()` 之前。`commonjs()` 会改写 `require()` 调用，之后插件就无法找到它们。

## 改写 `es-toolkit` 的导入 {#subpath-imports}

将 `subpathImports` 设置为 `true` 后，`es-toolkit` 的每个函数都会从各自的入口点导入。

```js
esToolkit({ subpathImports: true });
```

由于它会让大多数构建变慢，并且只有代码使用 `require()` 时包体积才会变小，因此默认关闭。请参见[效果](#effect)。

插件会改写从 `es-toolkit`、`es-toolkit/array` 等分类以及 `es-toolkit/compat` 的导入。它只处理你自己的代码，不处理 `node_modules`。

| 改写前                                        | 改写后                                                |
| --------------------------------------------- | ----------------------------------------------------- |
| `import { chunk } from 'es-toolkit'`          | `import { chunk } from 'es-toolkit/array/chunk'`      |
| `import { sum } from 'es-toolkit/math'`       | `import { sum } from 'es-toolkit/math/sum'`           |
| `import { isEqual } from 'es-toolkit/compat'` | `import isEqual from 'es-toolkit/compat/isEqual'`     |
| `import * as et from 'es-toolkit'`            | `et.chunk` 等成员分别从各自的入口点导入               |
| `const { chunk } = require('es-toolkit')`     | `const { chunk } = require('es-toolkit/array/chunk')` |
| `export { chunk } from 'es-toolkit'`          | `export { chunk } from 'es-toolkit/array/chunk'`      |

类型不会进入打包结果，因此保留在原来的路径。

以下导入不会被改写，其行为与没有插件时相同。

- 将对象作为值使用，例如 `import * as et from 'es-toolkit'` 之后使用 `fn(et)`
- `export * from 'es-toolkit'` 和 `import('es-toolkit')`
- `es-toolkit/fp`、`es-toolkit/server`、`es-toolkit/query-string` 和 `es-toolkit/types`

关于 Lodash 导入的改写规则，请参见[替换 Lodash](/zh_hans/compat/bundler-plugin#what-it-rewrites)。

## 效果 {#effect}

本节介绍通过 `subpathImports: true` 改写 `es-toolkit` 导入的效果。关于 Lodash，请参见[替换 Lodash 的效果](/zh_hans/compat/bundler-plugin#effect)。

### 包体积

如果你的代码使用 `require()`，包体积会变小。下表是通过 `const { chunk, ... } = require('es-toolkit')` 加载 10 个函数的应用的体积，经过压缩（minify）和 gzip 处理。

| 打包工具        | 不使用插件 | 使用插件 |
| --------------- | ---------- | -------- |
| Vite 8.4.6      | 16.7 kB    | 3.5 kB   |
| Rollup 5.2.1    | 19.3 kB    | 3.9 kB   |
| Rolldown 1.6.0  | 16.9 kB    | 3.5 kB   |
| webpack 5.114.4 | 14.6 kB    | 3.4 kB   |
| Rspack 2.3.7    | 17.2 kB    | 3.5 kB   |
| esbuild 0.28.2  | 20.5 kB    | 4.0 kB   |

如果使用 `import`，体积几乎相同，因为打包工具本来就会移除未使用的函数。在下面的两个应用中，差异不超过 1.1%。

### 构建时间

在大多数情况下，构建会稍慢一些。打包工具读取的 `es-toolkit` 文件变少了，但加载插件以及解析导入 `es-toolkit` 的文件也需要时间。

下表是在 1 个文件中导入 10 个函数的应用，以及在 200 个文件中导入 40 个函数的应用的构建时间。

| 打包工具        | 1 个文件，不使用 → 使用 | 200 个文件，不使用 → 使用 |
| --------------- | ----------------------- | ------------------------- |
| Vite 8.4.6      | 36 ms → 54 ms           | 43 ms → 73 ms             |
| Rollup 5.2.1    | 345 ms → 193 ms         | 599 ms → 747 ms           |
| Rolldown 1.6.0  | 15 ms → 40 ms           | 21 ms → 59 ms             |
| webpack 5.114.4 | 445 ms → 466 ms         | 593 ms → 654 ms           |
| Rspack 2.3.7    | 26 ms → 60 ms           | 38 ms → 102 ms            |
| esbuild 0.28.2  | 26 ms → 49 ms           | 34 ms → 81 ms             |

::: details 测量方法

- 测量环境为 Apple M1 Max、macOS 27.2.1、Node.js 24.13.0 和 `es-toolkit` 1.54.0。
- 每次构建都在新进程中运行，不使用缓存。时间是预热一次后 11 次构建的中位数，包含加载插件的时间，不包含加载打包工具的时间。
- 均为生产构建，使用各打包工具默认的压缩工具。Rollup 使用 `@rollup/plugin-terser`。
- 1 kB 为 1,000 字节。

:::

## 选项 {#options}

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

- `subpathImports`（`boolean`）：是否将 `es-toolkit` 的导入改写为按函数划分的路径。默认为 `false`。
- `include.files`（`Array<string | RegExp>`）：需要替换 Lodash 的文件。默认包含所有文件，也包括 `node_modules` 中的文件。
- `exclude.files`（`Array<string | RegExp>`）：不替换 Lodash 的文件。优先于 `include.files`。
- `exclude.functionNames`（`string[]`）：保留在 Lodash 中的函数。默认为 `[]`。
- `onUnsupported`（`'warn' | 'error' | 'ignore'`）：仍有代码需要 Lodash 时的处理方式。`'warn'` 列出这些代码，`'error'` 使构建失败，`'ignore'` 不做任何处理。默认为 `'warn'`。

`files` 中的字符串是 glob 模式。相对路径以运行打包工具的目录为基准。

`include` 和 `exclude` 只对 Lodash 生效，不影响改写哪些 `es-toolkit` 导入。

## 限制

### 在 Vitest 中模拟 `es-toolkit`

Vitest 会使用 Vite 配置中的插件。启用 `subpathImports` 后，你的代码导入的是 `es-toolkit/array/chunk`，因此 `vi.mock('es-toolkit')` 不起作用。

请在测试中关闭 `subpathImports`，以保留原来的导入。

```js
// vite.config.js

import { defineConfig } from 'vite';
import esToolkit from '@es-toolkit/unplugin/vite';

export default defineConfig({
  plugins: [esToolkit({ subpathImports: !process.env.VITEST })],
});
```

### Vite 开发服务器的请求增多

启用 `subpathImports` 后，Vite 开发服务器会将每个入口点作为单独的文件提供，因此浏览器发送的请求会增多。在上面的两个应用中，使用 10 个函数时请求数从 5 个增加到 15 个，使用 40 个函数时从 205 个增加到 247 个。
