# delay (Lodash 兼容性)

::: warning 请使用 `setTimeout`

这个 `delay` 函数只是 `setTimeout` 的简单包装器，但由于额外的类型验证和数字转换会产生轻微的开销。

请直接使用更快且标准的 `setTimeout`。

:::

设置一个定时器，在指定时间后执行函数。

```typescript
const timerId = delay(func, wait, ...args);
```

## 用法

### `delay(func, wait, ...args)`

当您想要将函数执行延迟特定时间时，请使用 `delay`。它对于动画定时、延迟用户反馈或调度异步操作很有用。

向 `delay` 传入要执行的函数和要等待的毫秒数，它会在这段时间过后执行该函数。从第三个参数开始的参数会在执行函数时原样传给它。

```typescript
import { delay } from 'es-toolkit/compat';

// 1 秒后执行函数
delay(() => {
  console.log('1秒后执行');
}, 1000);

// 2 秒后将 '张三' 和 30 作为参数传入并执行
delay(
  (name, age) => {
    console.log(`你好，${age}岁的${name}！`);
  },
  2000,
  '张三',
  30
);
// 2 秒后输出 '你好，30岁的张三！'
```

`delay` 接收函数、等待时间和参数的顺序与 `setTimeout` 相同。因此只需改个名字就可以直接使用 `setTimeout`，也可以不传参数，而是用箭头函数包装调用。

```typescript
import { delay } from 'es-toolkit/compat';

// 使用 delay
const timerId1 = delay(myFunction, 1000, 'arg1', 'arg2');

// 直接使用 setTimeout
const timerId2 = setTimeout(myFunction, 1000, 'arg1', 'arg2');

// 用箭头函数包装后传给 setTimeout
const timerId3 = setTimeout(() => myFunction('arg1', 'arg2'), 1000);
```

`delay` 返回的值与 `setTimeout` 的计时器 ID 相同。在函数执行之前把这个值传给 `clearTimeout`，就可以取消执行。

```typescript
import { delay } from 'es-toolkit/compat';

const timerId = delay(() => {
  console.log('已自动保存');
}, 5000);

// 在执行之前取消计时器
clearTimeout(timerId);
// 不会输出 '已自动保存'
```

#### 参数

- `func` (`Function`): 延迟后要执行的函数。
- `wait` (`number`): 要延迟的毫秒数。
- `...args` (`Array<any>`): 执行函数时要传递的参数。

#### 返回值

(`number`): 返回定时器 ID。可以使用 `clearTimeout()` 取消。
