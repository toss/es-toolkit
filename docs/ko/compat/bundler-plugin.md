---
description: 의존성 안의 Lodash까지 빌드할 때 es-toolkit/compat으로 바꾸는 방법
---

# 번들러 플러그인으로 Lodash 대체하기

`@es-toolkit/unplugin`은 빌드할 때 Lodash를 `es-toolkit/compat`으로 바꿔요. 의존성 안의 Lodash도 함께 바꾸고, 소스 코드는 고치지 않아도 돼요.

```diff
- import { isEqual } from 'lodash';
+ import isEqual from 'es-toolkit/compat/isEqual';
```

## 언제 쓰면 좋을까요

- **의존성이 Lodash를 쓸 때**: 차트 라이브러리처럼 `node_modules`에 있는 패키지의 import는 직접 바꿀 수 없어요. 플러그인을 쓰면 이런 경우에도 번들에서 Lodash를 뺄 수 있어요.
- **코드가 많아서 한 번에 바꾸기 어려울 때**: 먼저 `es-toolkit/compat`으로 배포하고, import는 시간을 두고 바꿀 수 있어요.

직접 쓰는 코드는 가능하면 import 경로를 바꾸는 것을 추천해요. 그러면 어떤 환경에서든 눈에 보이는 코드가 그대로 실행돼요. [마이그레이션 흐름](/ko/compat/intro#migration-flow)을 참고하세요.

## 설정

플러그인을 설치하고 번들러 설정에 추가하세요. 번들러별 설정 방법은 [번들러 플러그인](/ko/bundler-plugin#installation)을 참고하세요.

```js
// vite.config.js

import { defineConfig } from 'vite';
import esToolkit from '@es-toolkit/unplugin/vite';

export default defineConfig({
  plugins: [esToolkit()],
});
```

일부 파일이나 함수를 Lodash에 그대로 두려면 `exclude`를 쓰세요. 모든 옵션은 [옵션](/ko/bundler-plugin#options)에서 볼 수 있어요.

```js
esToolkit({
  exclude: {
    files: [/node_modules\/some-package/],
    functionNames: ['cloneDeep'],
  },
});
```

## 바뀌는 코드 {#what-it-rewrites}

`lodash`, `lodash-es`, 그리고 `lodash.isequal`처럼 함수 하나만 담은 패키지를 바꿔요. `require()`를 써도 `es-toolkit/compat` 전체가 번들에 들어가지 않도록, 함수마다 각각의 진입점에서 가져와요.

| 바꾸기 전                                   | 바꾼 후                                                          |
| ------------------------------------------- | ---------------------------------------------------------------- |
| `import { isEqual } from 'lodash'`          | `import isEqual from 'es-toolkit/compat/isEqual'`                |
| `import isEqual from 'lodash/isEqual'`      | `import isEqual from 'es-toolkit/compat/isEqual'`                |
| `import isEqual from 'lodash.isequal'`      | `import isEqual from 'es-toolkit/compat/isEqual'`                |
| `const { isEqual } = require('lodash')`     | `const isEqual = require('es-toolkit/compat/isEqual')`           |
| `const isEqual = require('lodash/isEqual')` | `const isEqual = require('es-toolkit/compat/isEqual')`           |
| `export { isEqual } from 'lodash'`          | `export { default as isEqual } from 'es-toolkit/compat/isEqual'` |

### `_` 객체

`import _ from 'lodash'`, `import * as _ from 'lodash'`, `const _ = require('lodash')`는 파일에서 `_`를 어떻게 쓰는지에 따라 다르게 바뀌어요.

| 사용하는 코드                                       | 결과                                                        |
| --------------------------------------------------- | ----------------------------------------------------------- |
| `_.isEqual(a, b)`                                   | `isEqual`을 `es-toolkit/compat/isEqual`에서 가져와요        |
| `_.partial(fn, _, 2)`                               | `_`가 `partial.placeholder`로 바뀌어요                      |
| `fn(_)`, `_[name]`, `{ ..._ }`                      | `_`를 `es-toolkit/compat`에서 가져와요                      |
| `_(array)`, `_.chain(array)`, `_.sortedUniq(array)` | `es-toolkit/compat`이 지원하지 않아서 `_`가 Lodash로 남아요 |

`fn(_)`처럼 `_`를 값으로 쓰면 플러그인은 어떤 함수가 쓰이는지 알 수 없어요. 그래서 이 파일 때문에 `es-toolkit/compat` 전체가 번들에 들어가고, `es-toolkit/compat`에 없는 함수는 `undefined`예요. 플러그인은 이런 파일의 목록을 경고로 보여 줘요.

### 지원하지 않는 함수

한 파일에서 지원하는 함수와 지원하지 않는 함수를 함께 가져오면, 지원하지 않는 함수만 Lodash에 남겨요.

```diff
- import { sortedUniq, uniq } from 'lodash';
+ import uniq from 'es-toolkit/compat/uniq';
+ import { sortedUniq } from 'lodash';
```

플러그인은 Lodash가 계속 필요한 파일과 코드를 경고로 보여 줘요.

```
[@es-toolkit/unplugin] Lodash stays in the bundle, because es-toolkit/compat cannot replace this code:
  src/index.js: _.chain, sortedUniq
```

esbuild는 이 경고를 출력하지 않아요. `result.warnings`에서 읽거나 `onUnsupported: 'error'`를 쓰세요.

## 효과 {#effect}

아래는 Lodash 함수 10개를 쓰는 앱에서 플러그인을 쓰기 전과 쓴 후의 크기예요. 압축(minify)하고 gzip을 적용했어요.

| 번들러          | `import _ from 'lodash'` | `import { get } from 'lodash-es'` | 의존성 안의 `require('lodash/get')` |
| --------------- | ------------------------ | --------------------------------- | ----------------------------------- |
| Vite 8.4.6      | 24.9 kB → 6.0 kB         | 8.6 kB → 6.0 kB                   | 10.2 kB → 7.7 kB                    |
| Rollup 5.2.1    | 25.4 kB → 6.1 kB         | 8.5 kB → 6.1 kB                   | 13.1 kB → 9.4 kB                    |
| Rolldown 1.6.0  | 25.1 kB → 6.0 kB         | 8.6 kB → 6.0 kB                   | 10.3 kB → 7.8 kB                    |
| webpack 5.114.4 | 25.0 kB → 6.0 kB         | 8.9 kB → 6.0 kB                   | 10.7 kB → 7.8 kB                    |
| Rspack 2.3.7    | 25.3 kB → 6.1 kB         | 8.7 kB → 6.1 kB                   | 10.7 kB → 8.0 kB                    |
| esbuild 0.28.2  | 26.9 kB → 6.3 kB         | 10.9 kB → 6.3 kB                  | 14.9 kB → 9.1 kB                    |

Lodash가 필요한 코드가 하나라도 남아 있으면 두 라이브러리가 모두 번들에 들어가서, 전보다 커질 수도 있어요. 배포하기 전에 [결과를 확인](#checking-the-result)하세요.

::: details 측정 방법

- 사용한 함수는 `get`, `set`, `merge`, `debounce`, `isEqual`, `cloneDeep`, `groupBy`, `pick`, `omit`, `orderBy`예요.
- `es-toolkit` 1.54.0, `lodash` 4.18.1, `lodash-es` 4.18.1, Node.js 24.13.0에서 측정했어요.
- 프로덕션 빌드이고, 번들러마다 기본 압축 도구를 썼어요. Rollup에는 `@rollup/plugin-terser`를 썼어요.
- 1 kB는 1,000바이트예요.

:::

## 한계 {#limitations}

### Lodash로 남는 코드

아래 코드는 `es-toolkit/compat`으로 바꿀 수 없어요. 계속 Lodash를 쓰고, 플러그인이 알려 줘요.

- `_(array)`, `_.chain(array)` 같은 메서드 체이닝
- `mixin`, `noConflict`, `runInContext`, `sortedUniq`, `sortedUniqBy`, `tap`, `thru`
- `lodash/fp`와 `lodash/_baseGet` 같은 내부 모듈
- `export * from 'lodash'`, `import('lodash')`, 그리고 `factory(require('lodash'))`처럼 어떻게 쓰이는지 알 수 없는 `require('lodash')`

### Lodash와 `es-toolkit/compat`의 차이

Lodash의 일부 동작은 [`es-toolkit/compat`이 지원하지 않아요](/ko/compat/intro#design-principles). 의존성이 이런 동작에 기대고 있다면 `exclude.files`로 Lodash를 그대로 쓰게 하세요.

### Vite 개발 서버와 Vitest

Vite 개발 서버와 Vitest에서는 Lodash가 그대로 실행돼요. Lodash는 `vite build`에서만 바뀌기 때문에, 배포하기 전에 빌드한 결과물을 확인하세요.

### 함수가 두 번 들어가는 경우

같은 함수를 한 곳에서는 `import`로, 다른 곳에서는 `require()`로 불러오면 번들에 두 벌이 들어가요. `lodash`와 `lodash-es`를 함께 쓸 때도 마찬가지예요.

### 엄격한 패키지 매니저

Lodash를 쓰는 패키지에서 `es-toolkit`을 찾을 수 있어야 해요. Yarn Plug'n'Play에 `pnpFallbackMode: none`을 설정한 경우처럼 엄격하게 설치하면, 그 패키지가 `es-toolkit`에 의존하지 않기 때문에 빌드가 실패해요.

## 결과 확인하기 {#checking-the-result}

번들에서 Lodash가 빠졌는지 확실히 하려면 `onUnsupported`를 `'error'`로 설정하세요. Lodash가 필요한 코드가 남아 있으면 빌드가 실패해요.

```js
esToolkit({ onUnsupported: 'error' });
```

`include`와 `exclude`로 Lodash에 남겨 둔 파일과 함수는 알려 주지 않아요.

번들에서 Lodash 내부에 있는 문자열인 `__lodash_hash_undefined__`를 찾아볼 수도 있어요. 이 문자열은 Lodash 전체 빌드와 `get`, `isEqual` 같은 함수에는 있지만, `chunk` 같은 작은 함수에는 없어요.

```sh
grep -rl __lodash_hash_undefined__ dist
```

## 다른 플러그인에서 옮기기

Wojciech Maj의 [`vite-plugin-es-toolkit`](https://github.com/wojtekmaj/vite-plugin-es-toolkit)과 D-Sketon의 [`es-toolkit-webpack-plugin`](https://github.com/D-Sketon/es-toolkit-webpack-plugin)이 이 아이디어를 `es-toolkit`에 먼저 가져왔어요. 두 제작자에게 진심으로 감사드려요.

`@es-toolkit/unplugin`으로 옮기려면 `es-toolkit`을 1.54.0 이상으로 올리고 설정을 바꾸세요.

| 바꾸기 전                                                    | 바꾼 후                                        |
| ------------------------------------------------------------ | ---------------------------------------------- |
| `vite-plugin-es-toolkit`의 `esToolkitPlugin()`               | `@es-toolkit/unplugin/vite`의 `esToolkit()`    |
| `es-toolkit-webpack-plugin`의 `new WebpackEsToolkitPlugin()` | `@es-toolkit/unplugin/webpack`의 `esToolkit()` |
| `es-toolkit-webpack-plugin`의 `excludes: ['isEqual']`        | `exclude: { functionNames: ['isEqual'] }`      |

결과는 이런 점이 달라요.

- 모든 함수를 `es-toolkit/compat` 대신 `es-toolkit/compat/isEqual` 같은 각각의 진입점에서 가져와요.
- `_.partial(fn, _, 2)`처럼 `_`를 자리표시자로 쓰는 코드가 올바르게 동작해요.
- `vite-plugin-es-toolkit`은 Vite 개발 서버에서도 직접 쓴 코드의 Lodash를 바꿔요. `@es-toolkit/unplugin`은 `vite build`에서만 바꿔요.
- `es-toolkit` import도 함께 바꿔요. 끄려면 [`subpathImports`](/ko/bundler-plugin#options)를 `false`로 설정하세요.
