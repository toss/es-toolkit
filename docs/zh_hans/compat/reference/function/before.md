# before (Lodash 兼容性)

::: warning 请使用 `es-toolkit` 的 [`before`](../../../reference/function/before.md)

由于复杂的类型验证和整数转换处理，这个 `before` 函数的运行速度较慢。

请使用更快、更现代的 `es-toolkit` 的 [before](../../../reference/function/before.md)。

:::

创建一个函数，该函数在指定次数内执行原始函数，之后返回最后一次的结果。

```typescript
const limitedFunction = before(n, func);
```

## 用法

### `before(n, func)`

当您想要限制函数只执行到特定次数时，请使用 `before`。这对于限制函数调用次数或只在初始设置阶段执行函数时非常有用。

向 `before` 传入次数 `n` 和一个函数，它会创建一个最多执行原始函数 `n - 1` 次的新函数。在下面的示例中，`n` 为 3，所以只有前两次调用会增加 `count`，从第三次调用开始直接返回最后一次的结果 `2`。

```typescript
import { before } from 'es-toolkit/compat';

let count = 0;
const beforeThree = before(3, () => ++count);

// 前两次调用会执行原始函数
console.log(beforeThree()); // 1
console.log(beforeThree()); // 2

// 从第三次调用开始返回最后一次的结果
console.log(beforeThree()); // 2
console.log(beforeThree()); // 2
```

传给新函数的参数会原样传递给原始函数。执行次数用完之后，即使传入不同的参数，也不会再执行原始函数。在下面的示例中，第三次调用虽然传入了 `'multiply'`，但不会进行计算，而是返回第二次调用的结果 `6`。

```typescript
import { before } from 'es-toolkit/compat';

const limitedCalculator = before(3, (operation, a, b) => {
  return operation === 'add' ? a + b : a - b;
});

// 参数会原样传递给原始函数
console.log(limitedCalculator('add', 5, 3)); // 8
console.log(limitedCalculator('subtract', 10, 4)); // 6

// 执行次数已用完，返回最后一次的结果
console.log(limitedCalculator('multiply', 7, 2)); // 6
```

如果 `n` 为 0 或 1，原始函数一次都不会执行。此时新函数始终返回 `undefined`。

```typescript
import { before } from 'es-toolkit/compat';

const neverCalled = before(0, () => '结果');
const alsoNeverCalled = before(1, () => '结果');

// 原始函数不会执行，所以返回 undefined
console.log(neverCalled()); // undefined
console.log(alsoNeverCalled()); // undefined
```

也可以不使用 `before`，而是用闭包自己实现。把调用次数和最后一次的结果保存在变量中，只在次数小于 `limit - 1` 时执行原始函数即可。

```typescript
import { before } from 'es-toolkit/compat';

// 使用 before
const beforeThree = before(3, myFunction);

// 用闭包自己实现
function createBefore(limit, callback) {
  let callCount = 0;
  let lastResult;

  return function (...args) {
    if (callCount < limit - 1) {
      lastResult = callback.apply(this, args);
      callCount++;
    }
    return lastResult;
  };
}

const beforeThreeAlternative = createBefore(3, myFunction);
```

它适用于初始化这类只需在开始时执行一次的操作。把 `n` 设为 2 时，原始函数只在第一次调用时执行，之后的调用会原样返回第一次的结果。

```typescript
import { before } from 'es-toolkit/compat';

const initialize = before(2, () => {
  console.log('正在初始化数据库...');
  return '初始化完成';
});

function query(sql) {
  initialize();
  return `执行查询: ${sql}`;
}

// 只在第一次查询时执行初始化
query('SELECT * FROM users'); // 输出 '正在初始化数据库...'
query('SELECT * FROM products'); // 不会再次执行初始化
```

#### 参数

- `n` (`number`): 函数执行的最大次数。执行到 n-1 次，从第 n 次调用开始返回最后结果。
- `func` (`Function`): 要限制的函数。

#### 返回值

(`Function`): 返回一个新函数，该函数在指定次数内执行原始函数，之后返回最后一次的结果。
