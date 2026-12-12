# isRegExp

检查给定值是否为 `RegExp` 实例。

```typescript
const result = isRegExp(value);
```

## 用法

### `isRegExp(value)`

当您想检查值是否为 `RegExp` 实例时,请使用 `isRegExp`。在区分正则表达式对象和普通字符串或其他对象时非常有用。

```typescript
import { isRegExp } from 'es-toolkit/predicate';

// RegExp 实例
const regex1 = /abc/;
const regex2 = new RegExp('abc');
const regex3 = new RegExp('\\d+', 'g');

console.log(isRegExp(regex1)); // true
console.log(isRegExp(regex2)); // true
console.log(isRegExp(regex3)); // true

// 非 RegExp 值
console.log(isRegExp('/abc/')); // false (字符串)
console.log(isRegExp('abc')); // false
console.log(isRegExp({})); // false
console.log(isRegExp(null)); // false
console.log(isRegExp(undefined)); // false
```

`isRegExp` 是类型守卫，因此在返回 `true` 的分支中，TypeScript 会将值缩小为 `RegExp` 类型。下面的示例中，如果传入正则表达式，就直接调用 `test`；如果传入字符串，就先将其转换为正则表达式再检查。两者都不是时返回 `false`。

```typescript
import { isRegExp } from 'es-toolkit/predicate';

function matchesPattern(pattern: unknown, text: string) {
  if (isRegExp(pattern)) {
    // pattern 被缩小为 RegExp 类型
    return pattern.test(text);
  }

  if (typeof pattern === 'string') {
    return new RegExp(pattern).test(text);
  }

  return false;
}

// 同时接受正则表达式和字符串模式
console.log(matchesPattern(/hello/, 'hello world')); // true
console.log(matchesPattern('\\d+', '123')); // true
console.log(matchesPattern(42, '42')); // false
```

#### 参数

- `value` (`unknown`): 要检查是否为 RegExp 实例的值。

#### 返回值

(`value is RegExp`): 如果值是 RegExp 实例,则返回 `true`,否则返回 `false`。
