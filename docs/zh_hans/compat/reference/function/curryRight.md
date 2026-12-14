# curryRight (Lodash 兼容性)

::: warning 请使用 `es-toolkit` 的 [`curryRight`](../../../reference/function/curryRight.md) 或手动闭包

由于复杂的占位符处理、参数数量验证和参数组合逻辑,这个 `curryRight` 函数运行较慢。

如果不需要占位符,请使用更快的 `es-toolkit` 的 [`curryRight`](../../../reference/function/curryRight.md) 或简单的闭包。

:::

从右到左柯里化一个函数,创建一个可以一次接受一个或多个参数的函数,从最后一个参数开始。

```typescript
const curriedFunction = curryRight(func, arity);
```

## 用法

### `curryRight(func, arity)`

当您想要从右到左柯里化一个函数并从最后一个参数开始部分应用参数时,请使用 `curryRight`。与常规的 `curry` 不同,它首先从最后一个参数开始处理。

之后传入柯里化函数的参数会放在之前传入的参数的左侧。一次传入多个参数时,这些参数会按照传入的顺序原样放入。因此在下面的示例中,`curriedSubtract(1)(2)(5)` 调用的是 `subtract(5, 2, 1)`,`curriedSubtract(1)(2, 5)` 调用的是 `subtract(2, 5, 1)`。

```typescript
import { curryRight } from 'es-toolkit/compat';

function subtract(a, b, c) {
  return a - b - c;
}

const curriedSubtract = curryRight(subtract);

// 从最后一个参数开始填充
console.log(curriedSubtract(1)(2)(5)); // 5 - 2 - 1 = 2
console.log(curriedSubtract(1, 2)(5)); // 5 - 1 - 2 = 2
console.log(curriedSubtract(1)(2, 5)); // 2 - 5 - 1 = -4
console.log(curriedSubtract(1, 2, 5)); // 1 - 2 - 5 = -6
```

`curry` 从第一个参数开始填充,`curryRight` 从最后一个参数开始填充。在下面的示例中,两个函数调用的都是 `divide(12, 3, 2)`,但传入参数的顺序相反。

```typescript
import { curry, curryRight } from 'es-toolkit/compat';

function divide(a, b, c) {
  return a / b / c;
}

// 从第一个参数开始填充
const leftCurried = curry(divide);
console.log(leftCurried(12)(3)(2)); // 12 / 3 / 2 = 2

// 从最后一个参数开始填充
const rightCurried = curryRight(divide);
console.log(rightCurried(2)(3)(12)); // 12 / 3 / 2 = 2
```

与主库的 `curryRight` 相比,这个函数可以一次接受多个参数,并且还支持 `curryRight.placeholder`。主库的 `curryRight` 一次只接受一个参数,因此像 `curriedMain(1, 2)` 这样调用时,`2` 会被忽略。

```typescript
// compat 版本(灵活但较慢)
import { curryRight } from 'es-toolkit/compat';
const curriedCompat = curryRight(subtract);
curriedCompat(1, 2)(5); // 5 - 1 - 2 = 2
curriedCompat(1)(curryRight.placeholder, 3)(2); // 2 - 3 - 1 = -2

// 主库版本(更快,一次只接受一个参数)
import { curryRight } from 'es-toolkit';
const curriedMain = curryRight(subtract);
curriedMain(1)(2)(5); // 5 - 2 - 1 = 2
curriedMain(1, 2)(5); // 2 被忽略,因此返回的是函数而不是结果
```

传入 `curryRight.placeholder` 可以把该位置留空,先确定其他参数。留空的位置会由下一次调用传入的参数填充。在下面的示例中,先确定第一个参数(名字)和第三个参数(时间),中间的动作之后再传入。

```typescript
import { curryRight } from 'es-toolkit/compat';

function formatMessage(name, action, time) {
  return `${name}在${time}${action}了`;
}

const curriedFormat = curryRight(formatMessage);

// 将中间的位置留空,确定名字和时间
const formatMorningAction = curriedFormat('张三', curryRight.placeholder, '上午9点');

// 填充留空的位置
console.log(formatMorningAction('登录')); // '张三在上午9点登录了'
```

可以通过 `arity` 设置收集到多少个参数后才调用原函数。如果省略,则使用 `func.length`。只有剩余参数(`...words`)的函数的 `func.length` 为 `0`,所以会在第一次调用时立即执行,但如果将 `arity` 设为 `3`,就会等到收集到 3 个参数为止。

```typescript
import { curryRight } from 'es-toolkit/compat';

function joinWords(...words) {
  return words.join(' ');
}

// 等到收集到 3 个参数为止
const curriedJoin = curryRight(joinWords, 3);
console.log(curriedJoin('currying')('learn')('I')); // 'I learn currying'
```

如果不需要 `curryRight.placeholder`,也可以直接用闭包进行柯里化。下面两个函数的结果相同,但闭包更快。

```typescript
import { curryRight } from 'es-toolkit/compat';

// 用 curryRight 进行柯里化
const curriedSubtract = curryRight((a, b, c) => a - b - c);

// 直接用闭包从最后一个参数开始接收
const manualCurryRight = c => b => a => a - b - c;

console.log(curriedSubtract(1)(2)(5)); // 2
console.log(manualCurryRight(1)(2)(5)); // 2
```

在预先确定后面的参数来创建可复用的函数时很有用。下面的示例预先确定日志函数的时间和级别,创建只需传入消息的 `errorLog` 和 `infoLog`。

```typescript
import { curryRight } from 'es-toolkit/compat';

function formatLog(message, level, timestamp) {
  return `[${timestamp}] ${level}: ${message}`;
}

const curriedLog = curryRight(formatLog);

// 预先确定时间和级别
const todayLog = curriedLog('2025-01-01');
const errorLog = todayLog('ERROR');
const infoLog = todayLog('INFO');

console.log(errorLog('数据库连接失败')); // '[2025-01-01] ERROR: 数据库连接失败'
console.log(infoLog('服务器已启动')); // '[2025-01-01] INFO: 服务器已启动'
```

#### 参数

- `func` (`Function`): 要从右到左柯里化的函数。
- `arity` (`number`, 可选): 函数的参数数量。如果省略,则使用 `func.length`。

#### 返回值

(`Function & { placeholder: symbol }`): 返回从右到左柯里化的函数。可以使用 `placeholder` 属性控制参数位置。
