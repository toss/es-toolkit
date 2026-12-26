# isJSONValue

与えられた値が有効な JSON 値かどうかを確認します。

```typescript
const result = isJSONValue(value);
```

## 使用法

### `isJSONValue(value)`

値が JSON としてシリアライズ可能な有効な値かどうかを確認したい場合に `isJSONValue` を使用してください。JSON 仕様に従い、有効な値は `null`、オブジェクト、配列、文字列、数値、真偽値です。この関数は他の JSON 関連型ガードの基礎となる関数です。

```typescript
import { isJSONValue } from 'es-toolkit/predicate';

// プリミティブな JSON 値
console.log(isJSONValue(null)); // true
console.log(isJSONValue('hello')); // true
console.log(isJSONValue(42)); // true
console.log(isJSONValue(true)); // true
console.log(isJSONValue(false)); // true

// オブジェクトと配列（内部の値もすべて有効である必要があります）
console.log(isJSONValue({ name: 'John', age: 30 })); // true
console.log(isJSONValue([1, 2, 3, 'text'])); // true
console.log(isJSONValue([])); // true (空の配列)
console.log(isJSONValue({})); // true (空のオブジェクト)

// ネストされた構造
const complexData = {
  user: {
    name: 'Alice',
    active: true,
    scores: [95, 87, 92],
  },
  metadata: null,
};
console.log(isJSONValue(complexData)); // true
```

JSON としてシリアライズできない値には `false` を返します。関数、`undefined`、`Symbol`、`BigInt`、そして `Date` や `RegExp` のようなクラスインスタンスは、JSON 仕様にない型です。オブジェクトや配列の中にこのような値が 1 つでも含まれていれば、そのオブジェクトや配列も `false` になります。

```typescript
import { isJSONValue } from 'es-toolkit/predicate';

// undefined は JSON でサポートされていません
console.log(isJSONValue(undefined)); // false

// 関数は JSON としてシリアライズできません
console.log(isJSONValue(() => {})); // false
console.log(isJSONValue(function () {})); // false

// Symbol は JSON でサポートされていません
console.log(isJSONValue(Symbol('test'))); // false

// Date オブジェクトは JSON では文字列に変換する必要があります
console.log(isJSONValue(new Date())); // false

// RegExp オブジェクトも JSON でサポートされていません
console.log(isJSONValue(/pattern/)); // false

// 関数や undefined が含まれるオブジェクト/配列
console.log(isJSONValue({ name: 'John', greet: () => {} })); // false
console.log(isJSONValue([1, 2, undefined])); // false

// BigInt は JSON でサポートされていません
console.log(isJSONValue(BigInt(123))); // false
```

`isJSONValue` は型ガードなので、`true` を返すと値が JSON 値の型に絞り込まれます。次の例では、検査を通過した値だけを `JSON.stringify` でシリアライズし、関数を含むオブジェクトのようにシリアライズできない値には `null` を返します。

```typescript
import { isJSONValue } from 'es-toolkit/predicate';

function safeJsonStringify(data: unknown): string | null {
  if (isJSONValue(data)) {
    // data は JSON 値の型に絞り込まれます
    return JSON.stringify(data);
  }

  return null;
}

// JSON 値の場合にだけシリアライズします
console.log(safeJsonStringify({ name: 'test', values: [1, 2, 3] })); // '{"name":"test","values":[1,2,3]}'
console.log(safeJsonStringify({ name: 'test', callback: () => {} })); // null
```

[`isJSONObject`](./isJSONObject.md) や [`isJSONArray`](./isJSONArray.md) と組み合わせると、JSON 値の種類に応じて処理を分けられます。次の例では、まず `isJSONValue` で JSON 値かどうかを確認し、オブジェクトならキーの一覧を、配列なら長さを、それ以外のプリミティブ値なら値をそのまま出力します。

```typescript
import { isJSONArray, isJSONObject, isJSONValue } from 'es-toolkit/predicate';

function describeJsonData(data: unknown) {
  if (!isJSONValue(data)) {
    throw new Error('Invalid JSON value');
  }

  // JSON 値の種類に応じて処理を分けます
  if (isJSONObject(data)) {
    console.log('JSON オブジェクトです:', Object.keys(data));
  } else if (isJSONArray(data)) {
    console.log('JSON 配列です:', data.length, '個の項目');
  } else {
    console.log('プリミティブな JSON 値です:', data);
  }
}
```

数値は有限な値の場合だけ `true` を返します。`Infinity`、`-Infinity`、`NaN` は `JSON.stringify` によって `null` に変換され、元の値をそのまま保存できないため `false` になります。空文字列、`0`、`false` は有効な JSON 値なので `true` を返します。

```typescript
import { isJSONValue } from 'es-toolkit/predicate';

// 有限でない数値は false を返します
console.log(isJSONValue(Infinity)); // false
console.log(isJSONValue(-Infinity)); // false
console.log(isJSONValue(NaN)); // false

// 空の値や偽と評価される値も JSON 値です
console.log(isJSONValue('')); // true
console.log(isJSONValue(0)); // true
console.log(isJSONValue(false)); // true
```

オブジェクトは、プロトタイプが `Object.prototype` または `null` であるプレーンオブジェクトの場合だけ `true` を返します。`Object.create` で別のオブジェクトをプロトタイプに指定して作ったオブジェクトは `false` を返します。

```typescript
import { isJSONValue } from 'es-toolkit/predicate';

// プロトタイプが null のオブジェクトは true を返します
const bareObject = Object.create(null);
bareObject.own = 'property';
console.log(isJSONValue(bareObject)); // true

// 別のオブジェクトをプロトタイプに持つオブジェクトは false を返します
const derivedObject = Object.create({ inherited: 'value' });
derivedObject.own = 'property';
console.log(isJSONValue(derivedObject)); // false
```

#### パラメータ

- `value` (`unknown`): 有効な JSON 値かどうかを確認する値です。

#### 戻り値

(`value is Record<string, any> | any[] | string | number | boolean | null`): 値が有効な JSON 値の場合は `true`、そうでなければ `false` を返します。
