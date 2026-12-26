# isRegExp

与えられた値が `RegExp` インスタンスかどうかを確認します。

```typescript
const result = isRegExp(value);
```

## 使用法

### `isRegExp(value)`

値が `RegExp` インスタンスかどうかを確認したい場合は `isRegExp` を使用してください。正規表現オブジェクトを通常の文字列や他のオブジェクトと区別する際に便利です。

```typescript
import { isRegExp } from 'es-toolkit/predicate';

// RegExp インスタンス
const regex1 = /abc/;
const regex2 = new RegExp('abc');
const regex3 = new RegExp('\\d+', 'g');

console.log(isRegExp(regex1)); // true
console.log(isRegExp(regex2)); // true
console.log(isRegExp(regex3)); // true

// RegExp でない値
console.log(isRegExp('/abc/')); // false (文字列)
console.log(isRegExp('abc')); // false
console.log(isRegExp({})); // false
console.log(isRegExp(null)); // false
console.log(isRegExp(undefined)); // false
```

`isRegExp` は型ガードなので、`true` を返した分岐の中では TypeScript が値を `RegExp` に絞り込みます。次の例では、正規表現を受け取った場合はそのまま `test` を呼び出し、文字列を受け取った場合は正規表現に変換してから検査します。どちらでもなければ `false` を返します。

```typescript
import { isRegExp } from 'es-toolkit/predicate';

function matchesPattern(pattern: unknown, text: string) {
  if (isRegExp(pattern)) {
    // pattern は RegExp 型に絞り込まれます
    return pattern.test(text);
  }

  if (typeof pattern === 'string') {
    return new RegExp(pattern).test(text);
  }

  return false;
}

// 正規表現と文字列パターンの両方を受け取って検査します
console.log(matchesPattern(/hello/, 'hello world')); // true
console.log(matchesPattern('\\d+', '123')); // true
console.log(matchesPattern(42, '42')); // false
```

#### パラメータ

- `value` (`unknown`): RegExp インスタンスかどうかを確認する値です。

#### 戻り値

(`value is RegExp`): 値が RegExp インスタンスの場合は `true`、それ以外の場合は `false` を返します。
