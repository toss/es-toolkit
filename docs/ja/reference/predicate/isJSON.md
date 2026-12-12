# isJSON

与えられた値が有効な JSON 文字列かどうかを確認します。

```typescript
const result = isJSON(value);
```

## 使用法

### `isJSON(value)`

文字列が有効な JSON 形式かどうかを確認したい場合に `isJSON` を使用してください。この関数は `JSON.parse()` でパースできる文字列かどうかを検査します。JSON 仕様に従い、オブジェクト、配列、文字列、数値、真偽値、`null` を表現するすべての文字列が有効です。

```typescript
import { isJSON } from 'es-toolkit/predicate';

// 有効な JSON 文字列
console.log(isJSON('{"name":"John","age":30}')); // true
console.log(isJSON('[1,2,3]')); // true
console.log(isJSON('"hello world"')); // true
console.log(isJSON('42')); // true
console.log(isJSON('true')); // true
console.log(isJSON('false')); // true
console.log(isJSON('null')); // true
console.log(isJSON('{}')); // true (空のオブジェクトは有効)
console.log(isJSON('[]')); // true (空の配列は有効)

// 無効な JSON 文字列
console.log(isJSON('undefined')); // false
console.log(isJSON('function() {}')); // false
console.log(isJSON('{name: "John"}')); // false (キーに引用符がない)
console.log(isJSON("{'name': 'John'}")); // false (シングルクォートを使用)
```

文字列でない値には常に `false` を返します。オブジェクトや配列のように JSON に変換できる値であっても、すでに JSON 文字列である値だけを `true` と判定します。

```typescript
import { isJSON } from 'es-toolkit/predicate';

// 文字列でなければ false を返します
console.log(isJSON({ name: 'John' })); // false
console.log(isJSON([1, 2, 3])); // false
console.log(isJSON(42)); // false
console.log(isJSON(true)); // false
console.log(isJSON(null)); // false
console.log(isJSON(undefined)); // false
```

`isJSON` は型ガードなので、`true` を返すと値が `string` に絞り込まれます。次の例のように、検査を通過した値はそのまま `JSON.parse` に渡せるので、パースエラーを別途処理する必要はありません。

```typescript
import { isJSON } from 'es-toolkit/predicate';

function parseConfig(input: unknown) {
  if (isJSON(input)) {
    // input は string 型に絞り込まれます
    return JSON.parse(input);
  }

  return null;
}

// JSON 文字列ならパースした値を、そうでなければ null を返します
console.log(parseConfig('{"theme":"dark"}')); // { theme: 'dark' }
console.log(parseConfig('{theme: dark}')); // null
```

複数行にわたってネストされた JSON も、`JSON.parse` でパースできれば `true` を返します。逆に、最後の項目の後ろにカンマを付けるなど、JavaScript のオブジェクトでは書けても JSON では許可されていない構文があると `false` を返します。

```typescript
import { isJSON } from 'es-toolkit/predicate';

const complexJson = `{
  "users": [
    {
      "id": 1,
      "name": "Alice",
      "preferences": {
        "theme": "dark",
        "notifications": true
      }
    }
  ],
  "meta": {
    "total": 1,
    "page": 1
  }
}`;

// ネストされた JSON も確認します
console.log(isJSON(complexJson)); // true

// 末尾にカンマがあると false を返します
console.log(isJSON('{ "name": "John", }')); // false
```

#### パラメータ

- `value` (`unknown`): 有効な JSON 文字列かどうかを確認する値です。

#### 戻り値

(`value is string`): 値が有効な JSON 文字列の場合は `true`、そうでなければ `false` を返します。
