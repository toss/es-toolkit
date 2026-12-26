# bind (Lodash 互換性)

::: warning `Function.prototype.bind()` を使用してください

この `bind` 関数は、複雑なプレースホルダー処理、コンストラクタ関数のチェック、引数のマージロジックにより、動作が遅くなります。プレースホルダーが不要な場合は、ネイティブの `Function.prototype.bind()` の方が高速でシンプルです。

より高速で標準的な `Function.prototype.bind()` を使用してください。

:::

関数の `this` コンテキストを固定し、一部の引数を事前に提供する関数を作成します。

```typescript
const boundFunction = bind(func, thisObj, ...partialArgs);
```

## 使用法

### `bind(func, thisObj, ...partialArgs)`

関数の `this` コンテキストを固定したり、一部の引数を事前に提供したい場合は `bind` を使用してください。特に、プレースホルダーを使用して特定の位置の引数を後で提供したい場合に便利です。

`bind` に関数と `this` として使うオブジェクト、事前に渡す引数を渡すと、新しい関数を返します。返された関数を呼び出すと、事前に渡した引数の後ろに新しく渡した引数が付いて、元の関数が呼び出されます。下の例では、`this` が `object` に、最初の引数が `'こんにちは'` に固定されます。

```typescript
import { bind } from 'es-toolkit/compat';

function greet(greeting, punctuation) {
  return greeting + ' ' + this.user + punctuation;
}

const object = { user: '田中' };
const boundGreet = bind(greet, object, 'こんにちは');

// 最後の引数だけを渡します
console.log(boundGreet('!')); // 'こんにちは 田中!'
console.log(boundGreet('~')); // 'こんにちは 田中~'
```

`bind.placeholder` を使わないなら、ネイティブの `Function.prototype.bind()` と結果は同じです。ネイティブの `bind` の方が高速なので、その場合はネイティブの `bind` を使ってください。

```typescript
import { bind } from 'es-toolkit/compat';

// compat の bind を使います
const boundGreet1 = bind(greet, object, 'こんにちは');

// ネイティブの bind を使います(より高速)
const boundGreet2 = greet.bind(object, 'こんにちは');

console.log(boundGreet1('!')); // 'こんにちは 田中!'
console.log(boundGreet2('!')); // 'こんにちは 田中!'
```

`bind.placeholder` を渡すと、その位置を空けたまま、後ろの引数を先に決められます。空けた位置は、返された関数を呼び出すときに渡した引数で前から順に埋められます。下の例では、最後の引数である `'点'` だけを事前に決め、前の 3 つの引数は呼び出すときに渡します。

```typescript
import { bind } from 'es-toolkit/compat';

function calculate(operation, a, b, suffix) {
  return `${a} ${operation} ${b} = ${operation === '+' ? a + b : a - b}${suffix}`;
}

// 前の 3 つの位置を空けて、最後の引数だけを決めます
const calcWithSuffix = bind(calculate, null, bind.placeholder, bind.placeholder, bind.placeholder, '点');

console.log(calcWithSuffix('+', 5, 3)); // '5 + 3 = 8点'
console.log(calcWithSuffix('-', 10, 4)); // '10 - 4 = 6点'
```

返された関数を `new` で呼び出すと、`this` として渡した値は無視され、元の関数をコンストラクタとして呼び出します。下の例では、`city` を `'ソウル'` に決めておいたコンストラクタを作り、`new` で呼び出して `Person` インスタンスを作成します。

```typescript
import { bind } from 'es-toolkit/compat';

function Person(name, age, city) {
  this.name = name;
  this.age = age;
  this.city = city;
}

const SeoulPerson = bind(Person, null, bind.placeholder, bind.placeholder, 'ソウル');

// new で呼び出すと Person インスタンスが作成されます
const person = new SeoulPerson('田中', 30);
console.log(person); // Person { name: '田中', age: 30, city: 'ソウル' }
```

コールバックとして渡す関数の引数を一部固定したいときに便利です。下の例では、`parseInt` の 2 番目の引数である基数を `10` に固定します。そのため、`map` が渡すインデックスが基数として使われず、すべての文字列を 10 進数に変換します。

```typescript
import { bind } from 'es-toolkit/compat';

// 最初の位置は空けて、基数を 10 に固定します
const parseDecimal = bind(parseInt, null, bind.placeholder, 10);

console.log(['1', '2', '3'].map(parseDecimal)); // [1, 2, 3]

// parseInt をそのまま渡すと、インデックスが基数として使われます
console.log(['1', '2', '3'].map(parseInt)); // [1, NaN, NaN]
```

#### パラメータ

- `func` (`Function`): バインドする関数。
- `thisObj` (`any`, オプション): 関数にバインドする `this` 値。
- `...partialArgs` (`Array<any>`): 事前に提供する引数。`bind.placeholder` を使用して後で提供する位置を指定できます。

#### 戻り値

(`Function`): `this` が固定され、一部の引数が事前に適用された新しい関数を返します。
