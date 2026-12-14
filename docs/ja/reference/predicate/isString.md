# isString

与えられた値が文字列かどうかを確認します。

```typescript
const result = isString(value);
```

## 使用法

### `isString(value)`

値が文字列かどうかを確認したい場合は `isString` を使用してください。文字列タイプを他のプリミティブ型やオブジェクトと区別する際に便利です。

```typescript
import { isString } from 'es-toolkit/predicate';

// 文字列の値
console.log(isString('hello')); // true
console.log(isString('')); // true
console.log(isString('123')); // true
console.log(isString('true')); // true

// 文字列でない値
console.log(isString(123)); // false
console.log(isString(true)); // false
console.log(isString(null)); // false
console.log(isString(undefined)); // false
console.log(isString([])); // false
console.log(isString({})); // false
console.log(isString(new String('hello'))); // false (String オブジェクト)
```

`isString` は型ガードなので、`true` を返した分岐では値が `string` に絞り込まれ、`trim` のような文字列メソッドをそのまま呼び出せます。次の例では、文字列なら前後の空白を取り除いて小文字に変換し、文字列でなければ `String` で変換します。

```typescript
import { isString } from 'es-toolkit/predicate';

function normalizeText(input: unknown): string {
  if (isString(input)) {
    // input は string 型に絞り込まれます
    return input.trim().toLowerCase();
  }

  return String(input);
}

// 文字列だけ空白を取り除いて小文字に変換します
console.log(normalizeText('  HELLO  ')); // 'hello'
console.log(normalizeText(123)); // '123'
console.log(normalizeText(null)); // 'null'
```

#### パラメータ

- `value` (`unknown`): 文字列かどうかを確認する値です。

#### 戻り値

(`value is string`): 値が文字列の場合は `true`、それ以外の場合は `false` を返します。
