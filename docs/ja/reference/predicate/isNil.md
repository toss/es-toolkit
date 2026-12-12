# isNil

値が`null`または`undefined`であるかを確認します。

```typescript
const result = isNil(value);
```

## 使用法

### `isNil(value)`

値が`null`や`undefined`であるかを確認したい場合は、`isNil`を使用してください。

```typescript
import { isNil } from 'es-toolkit/predicate';

// null または undefined の値
console.log(isNil(null)); // true
console.log(isNil(undefined)); // true

// その他の値
console.log(isNil(0)); // false
console.log(isNil('')); // false
console.log(isNil(false)); // false
console.log(isNil([])); // false
console.log(isNil({})); // false
```

`isNil`は型ガードなので、TypeScriptが分岐ごとに値の型を絞り込みます。次の例では、`string | null | undefined`型の`value`は、`isNil`が`true`を返した分岐では`null | undefined`に、`else`分岐では`string`に絞り込まれます。そのため、`else`分岐では`toUpperCase`をそのまま呼び出せます。

```typescript
import { isNil } from 'es-toolkit/predicate';

function processValue(value: string | null | undefined) {
  if (isNil(value)) {
    // valueはnull | undefined型に絞り込まれます
    console.log('値が空です');
  } else {
    // valueはstring型に絞り込まれます
    console.log(value.toUpperCase());
  }
}
```

#### パラメータ

- `value` (`unknown`): `null`または`undefined`であるかを確認する値です。

#### 戻り値

(`value is null | undefined`): 値が`null`または`undefined`の場合は`true`、そうでない場合は`false`を返します。
