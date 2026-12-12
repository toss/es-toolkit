# isJSON

检查给定值是否为有效的 JSON 字符串。

```typescript
const result = isJSON(value);
```

## 用法

### `isJSON(value)`

当您想确认某个字符串是否为有效的 JSON 格式时，请使用 `isJSON`。此函数检查字符串是否可以用 `JSON.parse()` 解析。根据 JSON 规范，有效值包括表示对象、数组、字符串、数字、布尔值、`null` 的所有字符串。

```typescript
import { isJSON } from 'es-toolkit/predicate';

// 有效的 JSON 字符串
console.log(isJSON('{"name":"John","age":30}')); // true
console.log(isJSON('[1,2,3]')); // true
console.log(isJSON('"hello world"')); // true
console.log(isJSON('42')); // true
console.log(isJSON('true')); // true
console.log(isJSON('false')); // true
console.log(isJSON('null')); // true
console.log(isJSON('{}')); // true (空对象有效)
console.log(isJSON('[]')); // true (空数组有效)

// 无效的 JSON 字符串
console.log(isJSON('undefined')); // false
console.log(isJSON('function() {}')); // false
console.log(isJSON('{name: "John"}')); // false (键没有引号)
console.log(isJSON("{'name': 'John'}")); // false (使用单引号)
```

对于不是字符串的值，始终返回 `false`。即使是对象或数组这样可以转换为 JSON 的值，也只有已经是 JSON 字符串的值才会被判定为 `true`。

```typescript
import { isJSON } from 'es-toolkit/predicate';

// 不是字符串时返回 false
console.log(isJSON({ name: 'John' })); // false
console.log(isJSON([1, 2, 3])); // false
console.log(isJSON(42)); // false
console.log(isJSON(true)); // false
console.log(isJSON(null)); // false
console.log(isJSON(undefined)); // false
```

`isJSON` 是类型守卫，返回 `true` 时值会被缩小为 `string` 类型。如下例所示，通过检查的值可以直接传给 `JSON.parse`，无需另外处理解析错误。

```typescript
import { isJSON } from 'es-toolkit/predicate';

function parseConfig(input: unknown) {
  if (isJSON(input)) {
    // input 被缩小为 string 类型
    return JSON.parse(input);
  }

  return null;
}

// 如果是 JSON 字符串则返回解析后的值，否则返回 null
console.log(parseConfig('{"theme":"dark"}')); // { theme: 'dark' }
console.log(parseConfig('{theme: dark}')); // null
```

跨越多行的嵌套 JSON，只要能用 `JSON.parse` 解析，也会返回 `true`。反之，如果包含 JavaScript 对象中允许但 JSON 中不允许的语法，比如在最后一项后面加逗号，则返回 `false`。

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

// 也能检查嵌套的 JSON
console.log(isJSON(complexJson)); // true

// 有尾随逗号时返回 false
console.log(isJSON('{ "name": "John", }')); // false
```

#### 参数

- `value` (`unknown`): 要检查是否为有效 JSON 字符串的值。

#### 返回值

(`value is string`): 如果值为有效的 JSON 字符串则返回 `true`，否则返回 `false`。
