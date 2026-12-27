---
description: ビルド時にLodashをes-toolkit/compatに置き換え、必要に応じてes-toolkitのインポートも関数ごとのパスに書き換えるプラグイン
---

# バンドラープラグイン

`es-toolkit`または`lodash`を使うプロジェクトでビルド結果を最適化するには、`@es-toolkit/unplugin`バンドラープラグインを使ってください。

## インストール {#installation}

`es-toolkit`と一緒に、プラグインを開発用の依存パッケージとしてインストールしてください。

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

`es-toolkit` 1.54.0以降が必要です。バンドラーはNode.js 20.19以降、または22.12以降で実行してください。

## 機能

### 1. プロジェクト全体からLodashを取り除く

`es-toolkit/compat`は[Lodashと同じ動作をしながら、より小さく高速です](/ja/compat/intro)。そのため、プロジェクト全体をLodashから`es-toolkit`へ移行したいことがあります。

しかし、自分のコードをすべて`es-toolkit/compat`に移行しても、依存パッケージがLodashを使っていれば、ビルド結果にLodashが残ります。たとえば、次のような場合です。

```js
// src/index.js (自分のコード)
import { chunk } from 'es-toolkit/compat';
import { Chart } from 'some-chart';

// node_modules/some-chart/index.js (依存パッケージ)
const isEqual = require('lodash/isEqual');
```

`@es-toolkit/unplugin`を使うと、依存パッケージが使うLodashも`es-toolkit/compat`に置き換えられます。ビルド時に、`lodash`をインポートするコードを自動で書き換えます。

```diff
// node_modules/some-chart/index.js
- const isEqual = require('lodash/isEqual');
+ const isEqual = require('es-toolkit/compat/isEqual');
```

### 2. ライブラリでバレルファイルの参照をなくす {#modularize-imports}

ライブラリを作るときにも、`es-toolkit`の小さく高速な関数を使えます。通常は、次のようにインポートを書きます。

```typescript
import { sum } from 'es-toolkit';
```

この書き方では、`es-toolkit`のすべての関数を再エクスポートするバレルファイル（barrel file）を通して関数をインポートします。そのため、ライブラリを使うアプリで、不要なファイルまで多く探索することがあります。

`transform.modularizeImports`オプションをオンにすると、ライブラリのビルド時にインポートを次のように書き換えて出力します。アプリは必要なファイルだけを探索すれば済みます。

```typescript
import { sum } from 'es-toolkit/math/sum';
```

具体的には、`es-toolkit`、`es-toolkit/array`などのカテゴリ、`es-toolkit/compat`からのインポートを書き換えます。自分のコードにだけ適用され、`node_modules`は書き換えません。

| 書き換え前                                    | 書き換え後                                                                        |
| --------------------------------------------- | --------------------------------------------------------------------------------- |
| `import { chunk } from 'es-toolkit'`          | `import { chunk } from 'es-toolkit/array/chunk'`                                  |
| `import { sum } from 'es-toolkit/math'`       | `import { sum } from 'es-toolkit/math/sum'`                                       |
| `import { isEqual } from 'es-toolkit/compat'` | `import isEqual from 'es-toolkit/compat/isEqual'`                                 |
| `import * as toolkit from 'es-toolkit'`       | `toolkit.chunk`などのメンバーを、それぞれのエントリーポイントからインポートします |
| `const { chunk } = require('es-toolkit')`     | `const { chunk } = require('es-toolkit/array/chunk')`                             |
| `export { chunk } from 'es-toolkit'`          | `export { chunk } from 'es-toolkit/array/chunk'`                                  |

型はバンドルに含まれないため、元のパスのまま残します。

次のインポートは書き換えません。プラグインがないときと同じように動作します。

- `import * as toolkit from 'es-toolkit'`でインポートし、`fn(toolkit)`のようにオブジェクトを値として使う場合
- `export * from 'es-toolkit'`と`import('es-toolkit')`
- `es-toolkit/fp`、`es-toolkit/server`、`es-toolkit/query-string`、`es-toolkit/types`

::: info
インポートを書き換える処理によってビルド時間が少し長くなることがあるため、`transform.modularizeImports`のデフォルトは`false`です。ライブラリを提供する場合にオンにしてください。

```js
esToolkit({ transform: { modularizeImports: true } });
```

:::

## 設定

バンドラーごとにエントリーポイントがあります。お使いのバンドラーの設定にプラグインを追加してください。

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
  // 既存のNext.jsの設定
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

Vue、Svelte、Astroのコンポーネントを書いている場合は、`plugins: [vue(), esToolkit()]`のように、コンポーネントをコンパイルするプラグインの後ろに`esToolkit()`を置いてください。

開発サーバーではLodashを置き換えません。[Lodashを置き換えるときの制限](/ja/compat/bundler-plugin#limitations)をご覧ください。

### Next.js

`withEsToolkit()`は、`next build`と`next dev`でTurbopackとwebpackの両方を設定します。Turbopackを使うにはNext.js 16以降が必要です。

プラグインの[オプション](#options)は2番目の引数に渡してください。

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

`esToolkit()`は`commonjs()`より前に置いてください。`commonjs()`が`require()`の呼び出しを書き換えると、プラグインが見つけられなくなります。

## オプション {#options}

```js
esToolkit({
  transform: { replaceLodash: true, modularizeImports: false },
  checks: { unsupportedLodash: 'warn' },
});
```

- `transform.replaceLodash` (`boolean | object`): Lodashを`es-toolkit/compat`に置き換えるかどうかです。デフォルトは`true`で、`node_modules`の中も含むすべてのファイルに適用されます。
- `transform.modularizeImports` (`boolean | object`): `es-toolkit`のインポートを関数ごとのパスに書き換えるかどうかです。デフォルトは`false`です。オンにすると自分のコードにだけ適用され、`node_modules`は書き換えません。
- `checks.unsupportedLodash` (`'warn' | 'error' | 'ignore'`): Lodashが必要なコードが残っているときの動作です。`'warn'`はそのコードを一覧で表示し、`'error'`はビルドを失敗させ、`'ignore'`は何もしません。デフォルトは`'warn'`です。

`transform`の各オプションに`true`の代わりにオブジェクトを渡すと、適用する範囲を指定できます。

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

- `include.files` (`Array<string | RegExp>`): 適用するファイルです。デフォルトでは、すべてのファイルが対象です。
- `exclude.files` (`Array<string | RegExp>`): 適用しないファイルです。`include.files`より優先されます。`modularizeImports`では、デフォルトは`[/\/node_modules\//]`です。
- `exclude.functionNames` (`string[]`): インポートを書き換えずにそのまま残す関数です。デフォルトは`[]`です。

`files`の文字列はグロブパターンです。相対パスは、バンドラーを実行したディレクトリが基準になります。

## 注意点

- `_.chain`のように`es-toolkit/compat`がサポートしていないコードはLodashのまま残り、プラグインが警告で知らせます。詳しくは[バンドラープラグインでLodashを置き換える](/ja/compat/bundler-plugin)をご覧ください。
- `es-toolkit`をバンドルに含めないライブラリで`transform.modularizeImports`をオンにする場合は、書き換え後のパスも対象になるように、Vite、Rollup、Rolldownの`external`を`/^es-toolkit/`に設定してください。ライブラリを使うアプリにも`es-toolkit` 1.54.0以降が必要です。
- 依存パッケージがプロジェクトとは別の`es-toolkit`をインストールして使っている場合、その依存パッケージのLodashは置き換えず、警告で知らせます。古いバージョンには`es-toolkit/compat/isEqual`のような関数ごとのパスがないことがあるためです。
