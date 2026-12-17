# before (Lodash 互換性)

::: warning `es-toolkit` の [`before`](../../../reference/function/before.md) を使用してください

この `before` 関数は、複雑な型検証と整数変換処理により動作が遅くなります。

代わりに、より高速で現代的な `es-toolkit` の [before](../../../reference/function/before.md) を使用してください。

:::

指定された回数まで元の関数を実行し、その後は最後の結果を返す関数を作成します。

```typescript
const limitedFunction = before(n, func);
```

## 使用法

### `before(n, func)`

関数を特定の回数まで実行するように制限したい場合は `before` を使用してください。関数呼び出し回数を制限したり、初期設定段階でのみ関数を実行したい場合に便利です。

`before` に回数 `n` と関数を渡すと、元の関数を `n - 1` 回まで実行する新しい関数を作成します。以下の例では `n` が 3 なので、最初の2回だけ `count` を増やし、3回目の呼び出しからは最後の結果である `2` をそのまま返します。

```typescript
import { before } from 'es-toolkit/compat';

let count = 0;
const beforeThree = before(3, () => ++count);

// 最初の2回は元の関数を実行します
console.log(beforeThree()); // 1
console.log(beforeThree()); // 2

// 3回目の呼び出しからは最後の結果を返します
console.log(beforeThree()); // 2
console.log(beforeThree()); // 2
```

新しい関数に渡した引数は、元の関数にそのまま渡されます。実行回数を使い切った後は、別の引数で呼び出しても元の関数を実行しません。以下の例では3回目の呼び出しで `'multiply'` を渡していますが、計算はせず、2回目の呼び出しの結果である `6` を返します。

```typescript
import { before } from 'es-toolkit/compat';

const limitedCalculator = before(3, (operation, a, b) => {
  return operation === 'add' ? a + b : a - b;
});

// 引数を元の関数にそのまま渡します
console.log(limitedCalculator('add', 5, 3)); // 8
console.log(limitedCalculator('subtract', 10, 4)); // 6

// 実行回数を使い切ったので最後の結果を返します
console.log(limitedCalculator('multiply', 7, 2)); // 6
```

`n` が 0 または 1 の場合、元の関数は一度も実行されません。このとき、新しい関数は常に `undefined` を返します。

```typescript
import { before } from 'es-toolkit/compat';

const neverCalled = before(0, () => '結果');
const alsoNeverCalled = before(1, () => '結果');

// 元の関数が実行されないので undefined を返します
console.log(neverCalled()); // undefined
console.log(alsoNeverCalled()); // undefined
```

`before` を使わずに、クロージャで直接作ることもできます。呼び出し回数と最後の結果を変数に保存しておき、回数が `limit - 1` より小さいときだけ元の関数を実行すれば十分です。

```typescript
import { before } from 'es-toolkit/compat';

// before を使用します
const beforeThree = before(3, myFunction);

// クロージャで直接作ります
function createBefore(limit, callback) {
  let callCount = 0;
  let lastResult;

  return function (...args) {
    if (callCount < limit - 1) {
      lastResult = callback.apply(this, args);
      callCount++;
    }
    return lastResult;
  };
}

const beforeThreeAlternative = createBefore(3, myFunction);
```

初期化のように、最初に一度だけ実行すべき処理に便利です。`n` に 2 を渡すと、元の関数は最初の呼び出しでのみ実行され、以降の呼び出しは最初の結果をそのまま返します。

```typescript
import { before } from 'es-toolkit/compat';

const initialize = before(2, () => {
  console.log('データベースを初期化中...');
  return '初期化完了';
});

function query(sql) {
  initialize();
  return `クエリを実行: ${sql}`;
}

// 最初のクエリでのみ初期化を実行します
query('SELECT * FROM users'); // 'データベースを初期化中...' を出力します
query('SELECT * FROM products'); // 初期化は再実行しません
```

#### パラメータ

- `n` (`number`): 関数を実行する最大回数。n-1回まで実行され、n回目以降は最後の結果を返します。
- `func` (`Function`): 制限する関数。

#### 戻り値

(`Function`): 指定された回数まで元の関数を実行し、その後は最後の結果を返す新しい関数を返します。
