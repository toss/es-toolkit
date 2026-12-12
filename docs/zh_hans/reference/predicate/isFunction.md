# isFunction

检查给定值是否为函数。

```typescript
const result = isFunction(value);
```

## 用法

### `isFunction(value)`

当您想确认某个值是否为函数时，请使用 `isFunction`。可以检测一般函数、异步函数、生成器函数、构造函数等所有类型的函数。

```typescript
import { isFunction } from 'es-toolkit/predicate';

// 一般函数
console.log(isFunction(function () {})); // true
console.log(isFunction(() => {})); // true
console.log(isFunction(Array.prototype.slice)); // true

// 异步函数
console.log(isFunction(async function () {})); // true
console.log(isFunction(async () => {})); // true

// 生成器函数
console.log(isFunction(function* () {})); // true

// 构造函数
console.log(isFunction(Array)); // true
console.log(isFunction(Date)); // true
console.log(isFunction(RegExp)); // true
console.log(isFunction(Promise)); // true
```

对于不是函数的值，返回 `false`。即使是带有 `call` 方法的对象这样看起来像函数的值，只要用 `typeof` 检查的结果不是 `'function'`，就不会被视为函数。

```typescript
import { isFunction } from 'es-toolkit/predicate';

// 不是函数的值返回 false
console.log(isFunction({})); // false
console.log(isFunction([])); // false
console.log(isFunction('text')); // false
console.log(isFunction(42)); // false
console.log(isFunction(null)); // false
console.log(isFunction(undefined)); // false

// 看起来像函数的对象也返回 false
console.log(isFunction({ call: function () {} })); // false
```

`isFunction` 是类型守卫，因此在返回 `true` 的分支中可以将值作为函数调用。下面的示例中，只有当可选的回调是函数时，才会将计算结果传给它并调用。

```typescript
import { isFunction } from 'es-toolkit/predicate';

function doubleAll(numbers: number[], onDone?: unknown) {
  const result = numbers.map(n => n * 2);

  if (isFunction(onDone)) {
    // onDone 被缩小为函数类型，可以直接调用
    onDone(result);
  }

  return result;
}

// 只在回调是函数时调用
doubleAll([1, 2, 3], result => console.log(result)); // 输出 [2, 4, 6]
doubleAll([1, 2, 3], 'not a function'); // 不调用回调
```

#### 参数

- `value` (`unknown`): 要检查是否为函数的值。

#### 返回值

(`value is (...args: any[]) => any`): 如果值为函数则返回 `true`，否则返回 `false`。
