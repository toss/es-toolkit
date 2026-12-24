# curry (Lodash 互換性)

::: warning `es-toolkit` の `curry` または手動クロージャを使用してください
この `curry` 関数は、複雑なプレースホルダー処理、引数個数検証、引数合成ロジックにより、動作が遅くなります。

プレースホルダーが必要ない場合は、より高速な `es-toolkit` の [`curry`](../../../reference/function/curry.md) またはシンプルなクロージャを使用してください。
:::

関数をカリー化して、引数を一つずつ受け取るか、複数個を一度に受け取ることができる関数を作成します。

```typescript
const curriedFunction = curry(func, arity);
```

## 使用法

### `curry(func, arity)`

部分適用を容易にするために関数をカリー化したい場合に `curry` を使用します。引数を段階的に提供する場合や、プレースホルダーを使用して特定の位置の引数を後で提供する場合に便利です。

カリー化した関数には、引数を一つずつ渡しても、複数をまとめて渡しても構いません。受け取った引数が元の関数の引数の数だけ揃うと、そのときに元の関数を呼び出します。下の例では、引数をどのように分けて渡しても、`1`、`2`、`3` がすべて揃うと `add` が呼び出され、`6` を返します。

```typescript
import { curry } from 'es-toolkit/compat';

function add(a, b, c) {
  return a + b + c;
}

const curriedAdd = curry(add);

// 引数を分けて渡しても結果は同じです
console.log(curriedAdd(1)(2)(3)); // 6
console.log(curriedAdd(1, 2)(3)); // 6
console.log(curriedAdd(1)(2, 3)); // 6
console.log(curriedAdd(1, 2, 3)); // 6
```

メインライブラリの `curry` と比べると、この関数は一度に複数の引数を受け取れ、`curry.placeholder` にも対応しています。メインライブラリの `curry` は一度に引数を一つしか受け取らないため、`curriedMain(1, 2)` のように呼び出すと `2` は無視されます。

```typescript
// compat バージョン(柔軟だが遅い)
import { curry } from 'es-toolkit/compat';
const curriedCompat = curry(add);
curriedCompat(1, 2)(3); // 6
curriedCompat(1)(curry.placeholder, 3)(2); // 6

// メインライブラリバージョン(より高速、引数を一つずつしか受け取らない)
import { curry } from 'es-toolkit';
const curriedMain = curry(add);
curriedMain(1)(2)(3); // 6
curriedMain(1, 2)(3); // 2 が無視されるので、6 ではなく関数を返します
```

`curry.placeholder` を渡すと、その位置を空けたまま、後ろの引数から先に決められます。空けた位置は、次の呼び出しで渡した引数で前から順に埋められます。下の例では、3 番目の引数である `'!'` を先に決め、後から挨拶と名前を渡します。

```typescript
import { curry } from 'es-toolkit/compat';

function greet(greeting, name, punctuation) {
  return `${greeting}, ${name}${punctuation}`;
}

const curriedGreet = curry(greet);

// 前の 2 つの位置を空けて、最後の引数だけを決めます
const greetWithExclamation = curriedGreet(curry.placeholder, curry.placeholder, '!');
console.log(greetWithExclamation('Hello', 'John')); // 'Hello, John!'

// 最初の引数を決めた後、2 番目の位置を空けて 3 番目の引数を決めます
const sayHello = curriedGreet('Hello');
console.log(sayHello(curry.placeholder, '~')('Jane')); // 'Hello, Jane~'
```

`arity` で、いくつの引数が揃ったら元の関数を呼び出すかを決められます。省略すると `func.length` を使います。残余引数(`...words`)だけを持つ関数は `func.length` が `0` なので最初の呼び出しですぐに実行されますが、`arity` を `3` にすると引数が 3 つ揃うまで待ちます。

```typescript
import { curry } from 'es-toolkit/compat';

function joinWords(...words) {
  return words.join(' ');
}

// arity を省略するとすぐに実行されます
console.log(curry(joinWords)('I')); // 'I'

// 引数が 3 つ揃うまで待ちます
const curriedJoin = curry(joinWords, 3);
console.log(curriedJoin('I')('learn')('currying')); // 'I learn currying'
```

カリー化した関数を `new` で呼び出すと、元の関数をコンストラクタとして呼び出します。下の例では、`city` を `'Seoul'` に決めておいたコンストラクタを作り、`new` で呼び出して `Person` インスタンスを作成します。

```typescript
import { curry } from 'es-toolkit/compat';

function Person(name, age, city) {
  this.name = name;
  this.age = age;
  this.city = city;
}

const CurriedPerson = curry(Person);
const SeoulPerson = CurriedPerson(curry.placeholder, curry.placeholder, 'Seoul');

// new で呼び出すと Person インスタンスが作成されます
const person = new SeoulPerson('John', 30);
console.log(person); // Person { name: 'John', age: 30, city: 'Seoul' }
```

`curry.placeholder` が必要なければ、クロージャで直接カリー化しても構いません。下の 2 つの関数は同じ結果になりますが、クロージャの方が高速です。

```typescript
import { curry } from 'es-toolkit/compat';

// curry でカリー化します
const curriedAdd = curry((a, b, c) => a + b + c);

// クロージャで直接カリー化します
const manualCurry = a => b => c => a + b + c;

console.log(curriedAdd(1)(2)(3)); // 6
console.log(manualCurry(1)(2)(3)); // 6
```

よく使う引数をあらかじめ渡して、再利用できる関数を作るときに便利です。下の例では、配列を変換する関数をカリー化して、変換方法だけを決めておいた `mapDouble` と `filterEven` を作ります。

```typescript
import { curry } from 'es-toolkit/compat';

const map = curry((fn, array) => array.map(fn));
const filter = curry((predicate, array) => array.filter(predicate));

// 変換方法だけをあらかじめ決めておきます
const mapDouble = map(x => x * 2);
const filterEven = filter(x => x % 2 === 0);

const numbers = [1, 2, 3, 4, 5];
console.log(mapDouble(numbers)); // [2, 4, 6, 8, 10]
console.log(filterEven(numbers)); // [2, 4]
```

#### パラメータ

- `func` (`Function`): カリー化する関数。
- `arity` (`number`, オプション): 関数の引数個数。省略すると `func.length` が使用されます。

#### 戻り値

(`Function & { placeholder: symbol }`): カリー化された関数を返します。`placeholder` プロパティで引数の位置を制御できます。
