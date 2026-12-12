# curryRight (Lodash 互換性)

::: warning `es-toolkit` の [`curryRight`](../../../reference/function/curryRight.md) または手動クロージャを使用してください

この `curryRight` 関数は、複雑なプレースホルダー処理、引数数の検証、引数合成ロジックにより動作が遅くなります。

プレースホルダーが不要な場合は、より高速な `es-toolkit` の [`curryRight`](../../../reference/function/curryRight.md) またはシンプルなクロージャを使用してください。

:::

関数を右からカリー化し、最後の引数から1つずつまたは複数ずつ受け取ることができる関数を作成します。

```typescript
const curriedFunction = curryRight(func, arity);
```

## 使用法

### `curryRight(func, arity)`

関数を右からカリー化し、最後の引数から部分適用したい場合は `curryRight` を使用します。通常の `curry` とは異なり、最後の引数から先に処理します。

カリー化した関数に後から渡した引数は、先に渡した引数の左側に付きます。一度に複数の引数を渡すと、それらの引数は渡した順番のまま入ります。そのため下の例では、`curriedSubtract(1)(2)(5)` は `subtract(5, 2, 1)` を、`curriedSubtract(1)(2, 5)` は `subtract(2, 5, 1)` を呼び出します。

```typescript
import { curryRight } from 'es-toolkit/compat';

function subtract(a, b, c) {
  return a - b - c;
}

const curriedSubtract = curryRight(subtract);

// 最後の引数から埋めます
console.log(curriedSubtract(1)(2)(5)); // 5 - 2 - 1 = 2
console.log(curriedSubtract(1, 2)(5)); // 5 - 1 - 2 = 2
console.log(curriedSubtract(1)(2, 5)); // 2 - 5 - 1 = -4
console.log(curriedSubtract(1, 2, 5)); // 1 - 2 - 5 = -6
```

`curry` は最初の引数から、`curryRight` は最後の引数から埋めます。下の例では、2 つの関数は同じ `divide(12, 3, 2)` を呼び出しますが、引数を渡す順番が逆です。

```typescript
import { curry, curryRight } from 'es-toolkit/compat';

function divide(a, b, c) {
  return a / b / c;
}

// 最初の引数から埋めます
const leftCurried = curry(divide);
console.log(leftCurried(12)(3)(2)); // 12 / 3 / 2 = 2

// 最後の引数から埋めます
const rightCurried = curryRight(divide);
console.log(rightCurried(2)(3)(12)); // 12 / 3 / 2 = 2
```

メインライブラリの `curryRight` と比べると、この関数は一度に複数の引数を受け取れ、`curryRight.placeholder` にも対応しています。メインライブラリの `curryRight` は一度に引数を一つしか受け取らないため、`curriedMain(1, 2)` のように呼び出すと `2` は無視されます。

```typescript
// compat バージョン(柔軟だが遅い)
import { curryRight } from 'es-toolkit/compat';
const curriedCompat = curryRight(subtract);
curriedCompat(1, 2)(5); // 5 - 1 - 2 = 2
curriedCompat(1)(curryRight.placeholder, 3)(2); // 2 - 3 - 1 = -2

// メインライブラリバージョン(より高速、引数を一つずつしか受け取らない)
import { curryRight } from 'es-toolkit';
const curriedMain = curryRight(subtract);
curriedMain(1)(2)(5); // 5 - 2 - 1 = 2
curriedMain(1, 2)(5); // 2 が無視されるので、結果ではなく関数を返します
```

`curryRight.placeholder` を渡すと、その位置を空けたまま、ほかの引数を先に決められます。空けた位置は、次の呼び出しで渡した引数で埋められます。下の例では、最初の引数である名前と 3 番目の引数である時刻を先に決め、真ん中にある行動は後から渡します。

```typescript
import { curryRight } from 'es-toolkit/compat';

function formatMessage(name, action, time) {
  return `${name}さんが${time}に${action}しました`;
}

const curriedFormat = curryRight(formatMessage);

// 真ん中の位置を空けて、名前と時刻を決めます
const formatMorningAction = curriedFormat('田中', curryRight.placeholder, '午前9時');

// 空けた位置を埋めます
console.log(formatMorningAction('ログイン')); // '田中さんが午前9時にログインしました'
```

`arity` で、いくつの引数が揃ったら元の関数を呼び出すかを決められます。省略すると `func.length` を使います。残余引数(`...words`)だけを持つ関数は `func.length` が `0` なので最初の呼び出しですぐに実行されますが、`arity` を `3` にすると引数が 3 つ揃うまで待ちます。

```typescript
import { curryRight } from 'es-toolkit/compat';

function joinWords(...words) {
  return words.join(' ');
}

// 引数が 3 つ揃うまで待ちます
const curriedJoin = curryRight(joinWords, 3);
console.log(curriedJoin('currying')('learn')('I')); // 'I learn currying'
```

`curryRight.placeholder` が必要なければ、クロージャで直接カリー化しても構いません。下の 2 つの関数は同じ結果になりますが、クロージャの方が高速です。

```typescript
import { curryRight } from 'es-toolkit/compat';

// curryRight でカリー化します
const curriedSubtract = curryRight((a, b, c) => a - b - c);

// クロージャで直接、最後の引数から受け取ります
const manualCurryRight = c => b => a => a - b - c;

console.log(curriedSubtract(1)(2)(5)); // 2
console.log(manualCurryRight(1)(2)(5)); // 2
```

後ろの引数をあらかじめ決めておき、再利用できる関数を作るときに便利です。下の例では、ログ関数の時刻とレベルをあらかじめ決めて、メッセージだけを渡せばよい `errorLog` と `infoLog` を作ります。

```typescript
import { curryRight } from 'es-toolkit/compat';

function formatLog(message, level, timestamp) {
  return `[${timestamp}] ${level}: ${message}`;
}

const curriedLog = curryRight(formatLog);

// 時刻とレベルをあらかじめ決めておきます
const todayLog = curriedLog('2025-01-01');
const errorLog = todayLog('ERROR');
const infoLog = todayLog('INFO');

console.log(errorLog('データベース接続失敗')); // '[2025-01-01] ERROR: データベース接続失敗'
console.log(infoLog('サーバー起動')); // '[2025-01-01] INFO: サーバー起動'
```

#### パラメータ

- `func` (`Function`): 右からカリー化する関数です。
- `arity` (`number`, オプション): 関数の引数数です。省略すると `func.length` が使用されます。

#### 戻り値

(`Function & { placeholder: symbol }`): 右からカリー化された関数を返します。`placeholder` プロパティで引数の位置を制御できます。
