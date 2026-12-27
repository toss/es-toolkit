---
description: 빌드할 때 Lodash를 es-toolkit/compat으로 바꾸고, 원하면 es-toolkit import도 함수별 경로로 바꾸는 플러그인
---

# 번들러 플러그인

`@es-toolkit/unplugin`은 소스 코드를 고치지 않고, 빌드할 때 Lodash를 대체하는 번들러 플러그인이에요. 직접 쓴 코드와 `node_modules` 안의 `lodash`, `lodash-es`, `lodash.*`가 `es-toolkit/compat`으로 바뀌어요. 자세한 내용은 [Lodash 대체하기](/ko/compat/bundler-plugin)를 참고하세요.

[`es-toolkit` import를 함수별 경로로 바꾸는 기능](#subpath-imports)도 있어요. 이 기능은 기본으로 꺼져 있어요.

이 플러그인이 없어도 `es-toolkit`을 쓰는 데에는 문제가 없어요. 앱이나 의존성이 Lodash를 쓸 때, 또는 번들러가 트리 셰이킹을 하기 어려운 `require()`로 `es-toolkit`을 불러올 때 사용하세요.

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

`es-toolkit` 1.54.0 이상이 필요해요. 번들러는 Node.js 20.19 이상, 또는 22.12 이상에서 실행해야 해요. [번들이 지원하는 환경](/ko/browser-support)은 달라지지 않아요.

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
  { onUnsupported: 'error' }
);
```

### Rollup

`esToolkit()`을 `commonjs()`보다 앞에 두세요. `commonjs()`가 `require()` 호출을 바꾸고 나면 플러그인이 찾을 수 없어요.

## `es-toolkit` import 바꾸기 {#subpath-imports}

`subpathImports`를 `true`로 설정하면 `es-toolkit`의 함수를 각각의 진입점에서 가져와요.

```js
esToolkit({ subpathImports: true });
```

대부분의 빌드가 느려지고, 번들은 코드에서 `require()`를 쓸 때만 작아지기 때문에 기본으로 꺼져 있어요. [효과](#effect)를 참고하세요.

`es-toolkit`, `es-toolkit/array` 같은 카테고리, `es-toolkit/compat`에서 가져오는 import를 바꿔요. 직접 쓴 코드에만 적용하고, `node_modules`는 바꾸지 않아요.

| 바꾸기 전                                     | 바꾼 후                                               |
| --------------------------------------------- | ----------------------------------------------------- |
| `import { chunk } from 'es-toolkit'`          | `import { chunk } from 'es-toolkit/array/chunk'`      |
| `import { sum } from 'es-toolkit/math'`       | `import { sum } from 'es-toolkit/math/sum'`           |
| `import { isEqual } from 'es-toolkit/compat'` | `import isEqual from 'es-toolkit/compat/isEqual'`     |
| `import * as et from 'es-toolkit'`            | `et.chunk` 같은 멤버를 각각의 진입점에서 가져와요     |
| `const { chunk } = require('es-toolkit')`     | `const { chunk } = require('es-toolkit/array/chunk')` |
| `export { chunk } from 'es-toolkit'`          | `export { chunk } from 'es-toolkit/array/chunk'`      |

타입은 번들에 들어가지 않기 때문에 원래 경로에 그대로 둬요.

아래 import는 바꾸지 않아요. 플러그인이 없을 때와 똑같이 동작해요.

- `import * as et from 'es-toolkit'`으로 가져와서 `fn(et)`처럼 객체를 값으로 쓰는 경우
- `export * from 'es-toolkit'`과 `import('es-toolkit')`
- `es-toolkit/fp`, `es-toolkit/server`, `es-toolkit/query-string`, `es-toolkit/types`

Lodash import가 어떻게 바뀌는지는 [Lodash 대체하기](/ko/compat/bundler-plugin#what-it-rewrites)를 참고하세요.

## 효과 {#effect}

여기서는 `subpathImports: true`로 `es-toolkit` import를 바꿨을 때의 효과를 다뤄요. Lodash는 [Lodash를 대체했을 때의 효과](/ko/compat/bundler-plugin#effect)를 참고하세요.

### 번들 크기

코드에서 `require()`를 쓰면 번들이 작아져요. 아래는 `const { chunk, ... } = require('es-toolkit')`으로 함수 10개를 불러오는 앱의 크기예요. 압축(minify)하고 gzip을 적용했어요.

| 번들러          | 플러그인 없음 | 플러그인 있음 |
| --------------- | ------------- | ------------- |
| Vite 8.4.6      | 16.7 kB       | 3.5 kB        |
| Rollup 5.2.1    | 19.3 kB       | 3.9 kB        |
| Rolldown 1.6.0  | 16.9 kB       | 3.5 kB        |
| webpack 5.114.4 | 14.6 kB       | 3.4 kB        |
| Rspack 2.3.7    | 17.2 kB       | 3.5 kB        |
| esbuild 0.28.2  | 20.5 kB       | 4.0 kB        |

`import`를 쓰면 크기가 거의 같아요. 쓰지 않는 함수는 번들러가 이미 빼기 때문이에요. 아래 두 앱에서는 차이가 1.1% 이하였어요.

### 빌드 시간

대부분의 경우 빌드가 조금 느려져요. 번들러가 읽는 `es-toolkit` 파일은 줄어들지만, 플러그인을 불러오고 `es-toolkit`을 가져오는 파일을 분석하는 시간이 들기 때문이에요.

아래는 파일 1개에서 함수 10개를 가져오는 앱과, 파일 200개에서 함수 40개를 가져오는 앱의 빌드 시간이에요.

| 번들러          | 파일 1개, 없음 → 있음 | 파일 200개, 없음 → 있음 |
| --------------- | --------------------- | ----------------------- |
| Vite 8.4.6      | 36 ms → 54 ms         | 43 ms → 73 ms           |
| Rollup 5.2.1    | 345 ms → 193 ms       | 599 ms → 747 ms         |
| Rolldown 1.6.0  | 15 ms → 40 ms         | 21 ms → 59 ms           |
| webpack 5.114.4 | 445 ms → 466 ms       | 593 ms → 654 ms         |
| Rspack 2.3.7    | 26 ms → 60 ms         | 38 ms → 102 ms          |
| esbuild 0.28.2  | 26 ms → 49 ms         | 34 ms → 81 ms           |

::: details 측정 방법

- Apple M1 Max, macOS 27.2.1, Node.js 24.13.0, `es-toolkit` 1.54.0에서 측정했어요.
- 빌드마다 캐시 없이 새 프로세스를 실행했어요. 시간은 한 번 예열한 뒤 11번 빌드한 값의 중앙값이에요. 플러그인을 불러오는 시간은 들어 있고, 번들러를 불러오는 시간은 빠져 있어요.
- 프로덕션 빌드이고, 번들러마다 기본 압축 도구를 썼어요. Rollup에는 `@rollup/plugin-terser`를 썼어요.
- 1 kB는 1,000바이트예요.

:::

## 옵션 {#options}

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

- `subpathImports` (`boolean`): `es-toolkit` import를 함수별 경로로 바꿀지 정해요. 기본값은 `false`예요.
- `include.files` (`Array<string | RegExp>`): Lodash를 대체할 파일이에요. 기본으로 `node_modules`를 포함한 모든 파일이 대상이에요.
- `exclude.files` (`Array<string | RegExp>`): Lodash를 대체하지 않을 파일이에요. `include.files`보다 우선해요.
- `exclude.functionNames` (`string[]`): Lodash에 그대로 둘 함수예요. 기본값은 `[]`예요.
- `onUnsupported` (`'warn' | 'error' | 'ignore'`): Lodash가 계속 필요한 코드가 있을 때 할 일이에요. `'warn'`은 그 코드를 목록으로 보여 주고, `'error'`는 빌드를 실패시키고, `'ignore'`는 아무것도 하지 않아요. 기본값은 `'warn'`이에요.

`files`에 넣은 문자열은 글롭 패턴이에요. 상대 경로는 번들러를 실행한 디렉터리를 기준으로 해요.

`include`와 `exclude`는 Lodash에만 적용돼요. 어떤 `es-toolkit` import를 바꿀지에는 영향을 주지 않아요.

## 한계

### Vitest에서 `es-toolkit` 모킹하기

Vitest는 Vite 설정에 있는 플러그인을 그대로 써요. `subpathImports`를 켜면 코드가 `es-toolkit/array/chunk`를 가져오기 때문에 `vi.mock('es-toolkit')`이 효과가 없어요.

테스트에서는 `subpathImports`를 꺼서 원래 import를 유지하세요.

```js
// vite.config.js

import { defineConfig } from 'vite';
import esToolkit from '@es-toolkit/unplugin/vite';

export default defineConfig({
  plugins: [esToolkit({ subpathImports: !process.env.VITEST })],
});
```

### Vite 개발 서버의 요청 수 증가

`subpathImports`를 켜면 Vite 개발 서버가 진입점마다 파일을 하나씩 제공하기 때문에 브라우저가 보내는 요청이 늘어나요. 위의 두 앱에서는 함수가 10개일 때 5개에서 15개로, 40개일 때 205개에서 247개로 늘었어요.
