---
description: 빌드할 때 Lodash를 es-toolkit/compat으로 바꾸고, 원하면 es-toolkit import도 함수별 경로로 바꾸는 플러그인
---

# 번들러 플러그인

`es-toolkit` 또는 `lodash`를 사용하는 프로젝트에서 빌드 결과물을 최적화할 때 `@es-toolkit/unplugin` 번들러 플러그인을 사용하세요.

## 설치 {#installation}

`es-toolkit`과 함께, 플러그인을 개발 의존성으로 설치하세요.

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

`es-toolkit` 1.54.0 이상이 필요해요. 번들러는 Node.js 20.19 이상, 또는 22.12 이상에서 실행해야 해요.

## 기능

### 1. 프로젝트 전체의 Lodash 제거하기

`es-toolkit/compat`은 [Lodash와 똑같이 동작하면서 더 작고 빨라요](/ko/compat/intro). 그래서 프로젝트 전체를 Lodash에서 `es-toolkit`으로 옮기고 싶을 수 있어요.

그런데 직접 쓴 코드를 모두 `es-toolkit/compat`으로 옮기더라도, 의존성이 Lodash를 사용하고 있다면 빌드 결과물에는 Lodash가 남아요. 예를 들어 이런 경우예요.

```js
// src/index.js (직접 쓴 코드)
import { chunk } from 'es-toolkit/compat';
import { Chart } from 'some-chart';

// node_modules/some-chart/index.js (의존성)
const isEqual = require('lodash/isEqual');
```

`@es-toolkit/unplugin`을 사용하면 의존성이 사용하는 Lodash까지 `es-toolkit/compat`으로 교체할 수 있어요. 빌드할 때 `lodash`를 가져오는 코드를 자동으로 바꿔 줘요.

```diff
// node_modules/some-chart/index.js
- const isEqual = require('lodash/isEqual');
+ const isEqual = require('es-toolkit/compat/isEqual');
```

### 2. 라이브러리에서 Barrel File 참조 없애기 {#modularize-imports}

라이브러리를 만들 때도 `es-toolkit`의 작고 빠른 함수를 사용할 수 있어요. 그런데 보통은 다음과 같이 import 문을 작성해요.

```typescript
import { sum } from 'es-toolkit';
```

이렇게 하면 `es-toolkit`의 모든 함수를 다시 내보내는 Barrel File을 거쳐서 함수를 가져와요. 그래서 라이브러리를 사용하는 서비스에서 불필요하게 많은 파일을 탐색하게 될 수 있어요.

`transform.modularizeImports` 옵션을 켜면 라이브러리를 빌드할 때 import 문을 다음과 같이 바꿔서 내보내요. 서비스에서는 필요한 파일만 탐색하면 돼요.

```typescript
import { sum } from 'es-toolkit/math/sum';
```

구체적으로는 `es-toolkit`, `es-toolkit/array` 같은 카테고리, `es-toolkit/compat`에서 가져오는 import를 바꿔요. 직접 쓴 코드에만 적용되고, `node_modules`는 바꾸지 않아요.

| 바꾸기 전                                     | 바꾼 후                                                |
| --------------------------------------------- | ------------------------------------------------------ |
| `import { chunk } from 'es-toolkit'`          | `import { chunk } from 'es-toolkit/array/chunk'`       |
| `import { sum } from 'es-toolkit/math'`       | `import { sum } from 'es-toolkit/math/sum'`            |
| `import { isEqual } from 'es-toolkit/compat'` | `import isEqual from 'es-toolkit/compat/isEqual'`      |
| `import * as toolkit from 'es-toolkit'`       | `toolkit.chunk` 같은 멤버를 각각의 진입점에서 가져와요 |
| `const { chunk } = require('es-toolkit')`     | `const { chunk } = require('es-toolkit/array/chunk')`  |
| `export { chunk } from 'es-toolkit'`          | `export { chunk } from 'es-toolkit/array/chunk'`       |

타입은 번들에 들어가지 않기 때문에 원래 경로에 그대로 둬요.

아래 import는 바꾸지 않고, 플러그인이 없을 때와 똑같이 동작해요.

- `import * as toolkit from 'es-toolkit'`으로 가져와서 `fn(toolkit)`처럼 객체를 값으로 쓰는 경우
- `export * from 'es-toolkit'`과 `import('es-toolkit')`
- `es-toolkit/fp`, `es-toolkit/server`, `es-toolkit/query-string`, `es-toolkit/types`

::: info
import 문을 바꾸는 작업 때문에 빌드 시간이 조금 늘어날 수 있어서, `transform.modularizeImports`의 기본값은 `false`예요. 라이브러리를 만들어 제공하는 경우에 켜세요.

```js
esToolkit({ transform: { modularizeImports: true } });
```

:::

## 설정

번들러마다 진입점이 따로 있어요. 사용하는 번들러의 설정에 플러그인을 추가하세요.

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
  // 기존 Next.js 설정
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

Vue, Svelte, Astro 컴포넌트를 쓴다면 `plugins: [vue(), esToolkit()]`처럼 컴포넌트를 컴파일하는 플러그인 뒤에 `esToolkit()`을 두세요.

개발 서버에서는 Lodash를 바꾸지 않아요. [Lodash를 대체할 때의 한계](/ko/compat/bundler-plugin#limitations)를 참고하세요.

### Next.js

`withEsToolkit()`은 `next build`와 `next dev`에서 Turbopack과 webpack을 모두 설정해요. Turbopack을 쓰려면 Next.js 16 이상이 필요해요.

플러그인의 [옵션](#options)은 두 번째 인자로 넘기세요.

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

`esToolkit()`을 `commonjs()`보다 앞에 두세요. `commonjs()`가 `require()` 호출을 바꾸고 나면 플러그인이 찾을 수 없어요.

## 옵션 {#options}

```js
esToolkit({
  transform: { replaceLodash: true, modularizeImports: false },
  checks: { unsupportedLodash: 'warn' },
});
```

- `transform.replaceLodash` (`boolean | object`): Lodash를 `es-toolkit/compat`으로 대체할지 정해요. 기본값은 `true`이고, `node_modules`를 포함한 모든 파일에 적용돼요.
- `transform.modularizeImports` (`boolean | object`): `es-toolkit` import를 함수별 경로로 바꿀지 정해요. 기본값은 `false`예요. 켜면 직접 쓴 코드에만 적용되고, `node_modules`는 바꾸지 않아요.
- `checks.unsupportedLodash` (`'warn' | 'error' | 'ignore'`): Lodash가 계속 필요한 코드가 있을 때 할 일이에요. `'warn'`은 그 코드를 목록으로 보여 주고, `'error'`는 빌드를 실패시키고, `'ignore'`는 아무것도 하지 않아요. 기본값은 `'warn'`이에요.

`transform`의 각 옵션에 `true` 대신 객체를 넘기면, 적용할 범위를 정할 수 있어요.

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

- `include.files` (`Array<string | RegExp>`): 적용할 파일이에요. 기본으로 모든 파일이 대상이에요.
- `exclude.files` (`Array<string | RegExp>`): 적용하지 않을 파일이에요. `include.files`보다 우선해요. `modularizeImports`에서는 기본값이 `[/\/node_modules\//]`예요.
- `exclude.functionNames` (`string[]`): import를 바꾸지 않고 그대로 둘 함수예요. 기본값은 `[]`예요.

`files`에 넣은 문자열은 글롭 패턴이에요. 상대 경로는 번들러를 실행한 디렉터리를 기준으로 해요.

## 주의할 점

- `_.chain`처럼 `es-toolkit/compat`이 지원하지 않는 코드는 Lodash로 남고, 플러그인이 경고로 알려 줘요. 자세한 내용은 [번들러 플러그인으로 Lodash 대체하기](/ko/compat/bundler-plugin)를 참고하세요.
- `es-toolkit`을 번들에 넣지 않는 라이브러리에서 `transform.modularizeImports`를 켠다면, 바뀐 경로도 포함되도록 Vite, Rollup, Rolldown의 `external`을 `/^es-toolkit/`으로 설정하세요. 라이브러리를 사용하는 서비스에도 `es-toolkit` 1.54.0 이상이 필요해요.
- 의존성이 프로젝트와 다른 `es-toolkit`을 따로 설치해서 쓰면, 그 의존성의 Lodash는 바꾸지 않고 경고로 알려 줘요. 오래된 버전에는 `es-toolkit/compat/isEqual` 같은 함수별 경로가 없을 수 있기 때문이에요.
