# isFunction

与えられた値が関数かどうかを確認します。

```typescript
const result = isFunction(value);
```

## 使用法

### `isFunction(value)`

値が関数かどうかを確認したい場合に `isFunction` を使用してください。一般的な関数、非同期関数、ジェネレーター関数、コンストラクタ関数など、すべての種類の関数を検出できます。

```typescript
import { isFunction } from 'es-toolkit/predicate';

// 一般的な関数
console.log(isFunction(function () {})); // true
console.log(isFunction(() => {})); // true
console.log(isFunction(Array.prototype.slice)); // true

// 非同期関数
console.log(isFunction(async function () {})); // true
console.log(isFunction(async () => {})); // true

// ジェネレーター関数
console.log(isFunction(function* () {})); // true

// コンストラクタ関数
console.log(isFunction(Array)); // true
console.log(isFunction(Date)); // true
console.log(isFunction(RegExp)); // true
console.log(isFunction(Promise)); // true
```

関数でない値には `false` を返します。`call` メソッドを持つオブジェクトのように関数に似た値でも、`typeof` で確認したときに `'function'` でなければ関数とは見なしません。

```typescript
import { isFunction } from 'es-toolkit/predicate';

// 関数でない値は false を返します
console.log(isFunction({})); // false
console.log(isFunction([])); // false
console.log(isFunction('text')); // false
console.log(isFunction(42)); // false
console.log(isFunction(null)); // false
console.log(isFunction(undefined)); // false

// 関数のように見えるオブジェクトも false を返します
console.log(isFunction({ call: function () {} })); // false
```

`isFunction` は型ガードなので、`true` を返した分岐の中では値を関数として呼び出せます。次の例では、省略可能なコールバックが関数の場合にだけ、計算結果を渡して呼び出します。

```typescript
import { isFunction } from 'es-toolkit/predicate';

function doubleAll(numbers: number[], onDone?: unknown) {
  const result = numbers.map(n => n * 2);

  if (isFunction(onDone)) {
    // onDone が関数型に絞り込まれるので、そのまま呼び出せます
    onDone(result);
  }

  return result;
}

// コールバックが関数の場合にだけ呼び出します
doubleAll([1, 2, 3], result => console.log(result)); // [2, 4, 6] を出力します
doubleAll([1, 2, 3], 'not a function'); // コールバックを呼び出しません
```

#### パラメータ

- `value` (`unknown`): 関数かどうかを確認する値です。

#### 戻り値

(`value is (...args: any[]) => any`): 値が関数の場合は `true`、そうでなければ `false` を返します。
