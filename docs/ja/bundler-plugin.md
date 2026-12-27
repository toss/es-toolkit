---
description: ビルド時にLodashをes-toolkit/compatに置き換え、必要に応じてes-toolkitのインポートも関数ごとのパスに書き換えるプラグイン
---

# バンドラープラグイン

`@es-toolkit/unplugin`は、ソースコードを変えずに、ビルド時にLodashを置き換えるバンドラープラグインです。自分のコードと`node_modules`の中の`lodash`、`lodash-es`、`lodash.*`が`es-toolkit/compat`になります。詳しくは[Lodashの置き換え](/ja/compat/bundler-plugin)をご覧ください。

[`es-toolkit`のインポートを関数ごとのパスに書き換える機能](#subpath-imports)もあります。この機能はデフォルトでオフです。

`es-toolkit`はこのプラグインがなくても問題なく使えます。アプリや依存パッケージがLodashを使っている場合や、バンドラーがツリーシェイキングしにくい`require()`で`es-toolkit`を読み込んでいる場合に使ってください。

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

`es-toolkit` 1.54.0以降が必要です。バンドラーはNode.js 20.19以降、または22.12以降で実行してください。[バンドルがサポートする環境](/ja/browser-support)は変わりません。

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
  { onUnsupported: 'error' }
);
```

### Rollup

`esToolkit()`は`commonjs()`より前に置いてください。`commonjs()`が`require()`の呼び出しを書き換えると、プラグインが見つけられなくなります。

## `es-toolkit`のインポートの書き換え {#subpath-imports}

`subpathImports`を`true`に設定すると、`es-toolkit`の関数をそれぞれのエントリーポイントからインポートします。

```js
esToolkit({ subpathImports: true });
```

ほとんどのビルドが遅くなり、バンドルが小さくなるのはコードで`require()`を使っている場合だけなので、デフォルトではオフです。[効果](#effect)をご覧ください。

`es-toolkit`、`es-toolkit/array`などのカテゴリ、`es-toolkit/compat`からのインポートを書き換えます。対象は自分のコードだけで、`node_modules`は書き換えません。

| 書き換え前                                    | 書き換え後                                                                   |
| --------------------------------------------- | ---------------------------------------------------------------------------- |
| `import { chunk } from 'es-toolkit'`          | `import { chunk } from 'es-toolkit/array/chunk'`                             |
| `import { sum } from 'es-toolkit/math'`       | `import { sum } from 'es-toolkit/math/sum'`                                  |
| `import { isEqual } from 'es-toolkit/compat'` | `import isEqual from 'es-toolkit/compat/isEqual'`                            |
| `import * as et from 'es-toolkit'`            | `et.chunk`などのメンバーを、それぞれのエントリーポイントからインポートします |
| `const { chunk } = require('es-toolkit')`     | `const { chunk } = require('es-toolkit/array/chunk')`                        |
| `export { chunk } from 'es-toolkit'`          | `export { chunk } from 'es-toolkit/array/chunk'`                             |

型はバンドルに含まれないため、元のパスのまま残します。

次のインポートは書き換えません。プラグインがないときと同じように動作します。

- `import * as et from 'es-toolkit'`でインポートし、`fn(et)`のようにオブジェクトを値として使う場合
- `export * from 'es-toolkit'`と`import('es-toolkit')`
- `es-toolkit/fp`、`es-toolkit/server`、`es-toolkit/query-string`、`es-toolkit/types`

Lodashのインポートがどう書き換えられるかは、[Lodashの置き換え](/ja/compat/bundler-plugin#what-it-rewrites)をご覧ください。

## 効果 {#effect}

ここでは`subpathImports: true`で`es-toolkit`のインポートを書き換えた場合の効果を説明します。Lodashについては[Lodashを置き換えた場合の効果](/ja/compat/bundler-plugin#effect)をご覧ください。

### バンドルサイズ

コードで`require()`を使っている場合、バンドルが小さくなります。次の表は、`const { chunk, ... } = require('es-toolkit')`で10個の関数を読み込むアプリのサイズです。ミニファイしてgzipで圧縮しています。

| バンドラー      | プラグインなし | プラグインあり |
| --------------- | -------------- | -------------- |
| Vite 8.4.6      | 16.7 kB        | 3.5 kB         |
| Rollup 5.2.1    | 19.3 kB        | 3.9 kB         |
| Rolldown 1.6.0  | 16.9 kB        | 3.5 kB         |
| webpack 5.114.4 | 14.6 kB        | 3.4 kB         |
| Rspack 2.3.7    | 17.2 kB        | 3.5 kB         |
| esbuild 0.28.2  | 20.5 kB        | 4.0 kB         |

`import`を使っている場合、サイズはほとんど変わりません。使っていない関数は、バンドラーがすでに取り除いているためです。下の2つのアプリでは、差は1.1%以下でした。

### ビルド時間

ほとんどの場合、ビルドは少し遅くなります。バンドラーが読む`es-toolkit`のファイルは減りますが、プラグインを読み込み、`es-toolkit`をインポートするファイルを解析する時間がかかるためです。

次の表は、1個のファイルで10個の関数をインポートするアプリと、200個のファイルで40個の関数をインポートするアプリのビルド時間です。

| バンドラー      | 1ファイル、なし → あり | 200ファイル、なし → あり |
| --------------- | ---------------------- | ------------------------ |
| Vite 8.4.6      | 36 ms → 54 ms          | 43 ms → 73 ms            |
| Rollup 5.2.1    | 345 ms → 193 ms        | 599 ms → 747 ms          |
| Rolldown 1.6.0  | 15 ms → 40 ms          | 21 ms → 59 ms            |
| webpack 5.114.4 | 445 ms → 466 ms        | 593 ms → 654 ms          |
| Rspack 2.3.7    | 26 ms → 60 ms          | 38 ms → 102 ms           |
| esbuild 0.28.2  | 26 ms → 49 ms          | 34 ms → 81 ms            |

::: details 測定方法

- Apple M1 Max、macOS 27.2.1、Node.js 24.13.0、`es-toolkit` 1.54.0で測定しました。
- ビルドごとに、キャッシュなしで新しいプロセスを起動しました。時間は、1回のウォームアップの後に11回ビルドした値の中央値です。プラグインの読み込み時間は含み、バンドラーの読み込み時間は含みません。
- プロダクションビルドで、バンドラーごとの標準のミニファイアを使いました。Rollupでは`@rollup/plugin-terser`を使いました。
- 1 kBは1,000バイトです。

:::

## オプション {#options}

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

- `subpathImports` (`boolean`): `es-toolkit`のインポートを関数ごとのパスに書き換えるかどうかです。デフォルトは`false`です。
- `include.files` (`Array<string | RegExp>`): Lodashを置き換えるファイルです。デフォルトでは、`node_modules`の中も含むすべてのファイルが対象です。
- `exclude.files` (`Array<string | RegExp>`): Lodashを置き換えないファイルです。`include.files`より優先されます。
- `exclude.functionNames` (`string[]`): Lodashのまま残す関数です。デフォルトは`[]`です。
- `onUnsupported` (`'warn' | 'error' | 'ignore'`): Lodashが必要なコードが残っているときの動作です。`'warn'`はそのコードを一覧で表示し、`'error'`はビルドを失敗させ、`'ignore'`は何もしません。デフォルトは`'warn'`です。

`files`の文字列はグロブパターンです。相対パスは、バンドラーを実行したディレクトリが基準になります。

`include`と`exclude`はLodashにだけ適用されます。どの`es-toolkit`のインポートを書き換えるかには影響しません。

## 制限

### Vitestでの`es-toolkit`のモック

VitestはViteの設定にあるプラグインをそのまま使います。`subpathImports`をオンにすると、コードは`es-toolkit/array/chunk`をインポートするため、`vi.mock('es-toolkit')`は効果がありません。

テストでは`subpathImports`をオフにして、元のインポートを維持してください。

```js
// vite.config.js

import { defineConfig } from 'vite';
import esToolkit from '@es-toolkit/unplugin/vite';

export default defineConfig({
  plugins: [esToolkit({ subpathImports: !process.env.VITEST })],
});
```

### Vite開発サーバーのリクエストの増加

`subpathImports`をオンにすると、Viteの開発サーバーはエントリーポイントごとにファイルを配信するため、ブラウザーが送るリクエストが増えます。上の2つのアプリでは、関数が10個のとき5件から15件に、40個のとき205件から247件に増えました。
