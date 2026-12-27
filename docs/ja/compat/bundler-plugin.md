---
description: 依存パッケージの中のLodashも含めて、ビルド時にes-toolkit/compatに置き換える方法
---

# バンドラープラグインでLodashを置き換える

`@es-toolkit/unplugin`は、ビルド時にLodashを`es-toolkit/compat`に置き換えます。依存パッケージの中のLodashも置き換え、ソースコードを変える必要はありません。

```diff
- import { isEqual } from 'lodash';
+ import isEqual from 'es-toolkit/compat/isEqual';
```

## 使うとよい場面

- **依存パッケージがLodashを使っている場合**: チャートライブラリなど、`node_modules`にあるパッケージのインポートは変更できません。プラグインを使えば、この場合もバンドルからLodashを取り除けます。
- **コードが多く、一度に変えるのが難しい場合**: 先に`es-toolkit/compat`でリリースし、インポートは時間をかけて変えられます。

自分で書くコードは、できるだけインポートのパスを変えることをおすすめします。そうすれば、どの環境でも、目に見えるコードがそのまま実行されます。[マイグレーションの流れ](/ja/compat/intro#migration-flow)をご覧ください。

## 設定

プラグインをインストールし、バンドラーの設定に追加してください。バンドラーごとの設定方法は[バンドラープラグイン](/ja/bundler-plugin#installation)をご覧ください。

```js
// vite.config.js

import { defineConfig } from 'vite';
import esToolkit from '@es-toolkit/unplugin/vite';

export default defineConfig({
  plugins: [esToolkit()],
});
```

一部のファイルや関数をLodashのまま残すには、`exclude`を使ってください。すべてのオプションは[オプション](/ja/bundler-plugin#options)にあります。

```js
esToolkit({
  exclude: {
    files: [/node_modules\/some-package/],
    functionNames: ['cloneDeep'],
  },
});
```

## 書き換えられるコード {#what-it-rewrites}

`lodash`、`lodash-es`、そして`lodash.isequal`のように関数を1つだけ含むパッケージを書き換えます。`require()`を使っても`es-toolkit/compat`全体がバンドルに入らないように、関数ごとのエントリーポイントからインポートします。

| 書き換え前                                  | 書き換え後                                                       |
| ------------------------------------------- | ---------------------------------------------------------------- |
| `import { isEqual } from 'lodash'`          | `import isEqual from 'es-toolkit/compat/isEqual'`                |
| `import isEqual from 'lodash/isEqual'`      | `import isEqual from 'es-toolkit/compat/isEqual'`                |
| `import isEqual from 'lodash.isequal'`      | `import isEqual from 'es-toolkit/compat/isEqual'`                |
| `const { isEqual } = require('lodash')`     | `const isEqual = require('es-toolkit/compat/isEqual')`           |
| `const isEqual = require('lodash/isEqual')` | `const isEqual = require('es-toolkit/compat/isEqual')`           |
| `export { isEqual } from 'lodash'`          | `export { default as isEqual } from 'es-toolkit/compat/isEqual'` |

### `_`オブジェクト

`import _ from 'lodash'`、`import * as _ from 'lodash'`、`const _ = require('lodash')`は、ファイルの中で`_`をどう使うかによって書き換え方が変わります。

| 使い方                                              | 結果                                                                   |
| --------------------------------------------------- | ---------------------------------------------------------------------- |
| `_.isEqual(a, b)`                                   | `isEqual`を`es-toolkit/compat/isEqual`からインポートします             |
| `_.partial(fn, _, 2)`                               | `_`が`partial.placeholder`になります                                   |
| `fn(_)`, `_[name]`, `{ ..._ }`                      | `_`を`es-toolkit/compat`からインポートします                           |
| `_(array)`, `_.chain(array)`, `_.sortedUniq(array)` | `es-toolkit/compat`がサポートしていないため、`_`はLodashのまま残ります |

`fn(_)`のように`_`を値として使うと、プラグインはどの関数が使われるかを判断できません。そのファイルのために`es-toolkit/compat`全体がバンドルに入り、`es-toolkit/compat`にない関数は`undefined`になります。プラグインはこのようなファイルの一覧を警告として表示します。

### サポートしていない関数

1つのファイルで、サポートしている関数とサポートしていない関数を一緒にインポートすると、サポートしていない関数だけがLodashに残ります。

```diff
- import { sortedUniq, uniq } from 'lodash';
+ import uniq from 'es-toolkit/compat/uniq';
+ import { sortedUniq } from 'lodash';
```

プラグインは、Lodashが必要なファイルとコードを警告として表示します。

```
[@es-toolkit/unplugin] Lodash stays in the bundle, because es-toolkit/compat cannot replace this code:
  src/index.js: _.chain, sortedUniq
```

esbuildはこの警告を出力しません。`result.warnings`から読み取るか、`onUnsupported: 'error'`を使ってください。

## 効果 {#effect}

次の表は、Lodashの関数を10個使うアプリの、プラグインを使う前と使った後のサイズです。ミニファイしてgzipで圧縮しています。

| バンドラー      | `import _ from 'lodash'` | `import { get } from 'lodash-es'` | 依存パッケージの中の`require('lodash/get')` |
| --------------- | ------------------------ | --------------------------------- | ------------------------------------------- |
| Vite 8.4.6      | 24.9 kB → 6.0 kB         | 8.6 kB → 6.0 kB                   | 10.2 kB → 7.7 kB                            |
| Rollup 5.2.1    | 25.4 kB → 6.1 kB         | 8.5 kB → 6.1 kB                   | 13.1 kB → 9.4 kB                            |
| Rolldown 1.6.0  | 25.1 kB → 6.0 kB         | 8.6 kB → 6.0 kB                   | 10.3 kB → 7.8 kB                            |
| webpack 5.114.4 | 25.0 kB → 6.0 kB         | 8.9 kB → 6.0 kB                   | 10.7 kB → 7.8 kB                            |
| Rspack 2.3.7    | 25.3 kB → 6.1 kB         | 8.7 kB → 6.1 kB                   | 10.7 kB → 8.0 kB                            |
| esbuild 0.28.2  | 26.9 kB → 6.3 kB         | 10.9 kB → 6.3 kB                  | 14.9 kB → 9.1 kB                            |

Lodashが必要なコードが1つでも残っていると、両方のライブラリがバンドルに入り、以前より大きくなることもあります。デプロイする前に[結果を確認](#checking-the-result)してください。

::: details 測定方法

- 使った関数は`get`、`set`、`merge`、`debounce`、`isEqual`、`cloneDeep`、`groupBy`、`pick`、`omit`、`orderBy`です。
- `es-toolkit` 1.54.0、`lodash` 4.18.1、`lodash-es` 4.18.1、Node.js 24.13.0で測定しました。
- プロダクションビルドで、バンドラーごとの標準のミニファイアを使いました。Rollupでは`@rollup/plugin-terser`を使いました。
- 1 kBは1,000バイトです。

:::

## 制限 {#limitations}

### Lodashのまま残るコード

次のコードは`es-toolkit/compat`に置き換えられません。Lodashを使い続け、プラグインがそれを知らせます。

- `_(array)`や`_.chain(array)`のようなメソッドチェーン
- `mixin`、`noConflict`、`runInContext`、`sortedUniq`、`sortedUniqBy`、`tap`、`thru`
- `lodash/fp`と、`lodash/_baseGet`のような内部モジュール
- `export * from 'lodash'`、`import('lodash')`、そして`factory(require('lodash'))`のように使い方がわからない場所の`require('lodash')`

### Lodashと`es-toolkit/compat`の違い

Lodashの一部の動作は[`es-toolkit/compat`のサポート対象外](/ja/compat/intro#design-principles)です。依存パッケージがそのような動作に頼っている場合は、`exclude.files`でLodashのまま残してください。

### Viteの開発サーバーとVitest

Viteの開発サーバーとVitestでは、Lodashがそのまま実行されます。Lodashが置き換えられるのは`vite build`だけなので、デプロイする前にビルドの結果を確認してください。

### 関数が2回バンドルされる場合

同じ関数をある場所では`import`で、別の場所では`require()`で読み込むと、バンドルに2つ入ります。`lodash`と`lodash-es`を一緒に使う場合も同じです。

### 厳格なパッケージマネージャー

Lodashを使うパッケージから`es-toolkit`が見つかる必要があります。Yarn Plug'n'Playで`pnpFallbackMode: none`を設定した場合のような厳格なインストールでは、そのパッケージが`es-toolkit`に依存していないため、ビルドが失敗します。

## 結果を確認する {#checking-the-result}

バンドルからLodashがなくなったことを確実にするには、`onUnsupported`を`'error'`に設定してください。Lodashが必要なコードが残っていると、ビルドが失敗します。

```js
esToolkit({ onUnsupported: 'error' });
```

`include`と`exclude`でLodashに残したファイルと関数は知らせません。

Lodashの内部にある文字列`__lodash_hash_undefined__`をバンドルから探すこともできます。この文字列は、Lodash全体のビルドと`get`や`isEqual`などの関数にはありますが、`chunk`などの小さな関数にはありません。

```sh
grep -rl __lodash_hash_undefined__ dist
```

## 他のプラグインから移行する

Wojciech Majさんの[`vite-plugin-es-toolkit`](https://github.com/wojtekmaj/vite-plugin-es-toolkit)とD-Sketonさんの[`es-toolkit-webpack-plugin`](https://github.com/D-Sketon/es-toolkit-webpack-plugin)が、このアイデアを先に`es-toolkit`にもたらしました。お二人に心より感謝します。

`@es-toolkit/unplugin`に切り替えるには、`es-toolkit`を1.54.0以降に更新し、設定を変えてください。

| 変更前                                                      | 変更後                                        |
| ----------------------------------------------------------- | --------------------------------------------- |
| `vite-plugin-es-toolkit`の`esToolkitPlugin()`               | `@es-toolkit/unplugin/vite`の`esToolkit()`    |
| `es-toolkit-webpack-plugin`の`new WebpackEsToolkitPlugin()` | `@es-toolkit/unplugin/webpack`の`esToolkit()` |
| `es-toolkit-webpack-plugin`の`excludes: ['isEqual']`        | `exclude: { functionNames: ['isEqual'] }`     |

結果は次の点が異なります。

- すべての関数を、`es-toolkit/compat`ではなく`es-toolkit/compat/isEqual`のような関数ごとのエントリーポイントからインポートします。
- `_.partial(fn, _, 2)`のように、`_`をプレースホルダーとして使うコードが正しく動作します。
- `vite-plugin-es-toolkit`は、Viteの開発サーバーでも自分のコードのLodashを置き換えます。`@es-toolkit/unplugin`が置き換えるのは`vite build`だけです。
- `es-toolkit`のインポートも書き換えます。オフにするには、[`subpathImports`](/ja/bundler-plugin#options)を`false`に設定してください。
