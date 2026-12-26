# isString

检查给定值是否为字符串。

```typescript
const result = isString(value);
```

## 用法

### `isString(value)`

当您想检查值是否为字符串时,请使用 `isString`。在区分字符串类型和其他原始类型或对象时非常有用。

```typescript
import { isString } from 'es-toolkit/predicate';

// 字符串值
console.log(isString('hello')); // true
console.log(isString('')); // true
console.log(isString('123')); // true
console.log(isString('true')); // true

// 非字符串值
console.log(isString(123)); // false
console.log(isString(true)); // false
console.log(isString(null)); // false
console.log(isString(undefined)); // false
console.log(isString([])); // false
console.log(isString({})); // false
console.log(isString(new String('hello'))); // false (String 对象)
```

`isString` 是类型守卫，因此在返回 `true` 的分支中，值会被缩小为 `string` 类型，可以直接调用 `trim` 等字符串方法。下面的示例中，如果是字符串，就去除首尾空白并转换为小写；如果不是字符串，就用 `String` 进行转换。

```typescript
import { isString } from 'es-toolkit/predicate';

function normalizeText(input: unknown): string {
  if (isString(input)) {
    // input 被缩小为 string 类型
    return input.trim().toLowerCase();
  }

  return String(input);
}

// 只对字符串去除空白并转换为小写
console.log(normalizeText('  HELLO  ')); // 'hello'
console.log(normalizeText(123)); // '123'
console.log(normalizeText(null)); // 'null'
```

#### 参数

- `value` (`unknown`): 要检查是否为字符串的值。

#### 返回值

(`value is string`): 如果值是字符串,则返回 `true`,否则返回 `false`。
