# throttle (Lodash 兼容性)

::: warning 请使用 `es-toolkit` 的 `throttle`

此 `throttle` 函数为了 Lodash 兼容性在内部使用 debounce 函数,使其变得有些复杂。它还具有更复杂的默认值和选项处理。

请改用更快、更现代的 `es-toolkit` 的 [throttle](../../../reference/function/throttle.md)。

:::

限制函数调用,使其在指定时间间隔内最多执行一次。

```typescript
const throttledFunc = throttle(func, wait, options);
```

## 用法

### `throttle(func, wait, options)`

当您想限制函数调用在指定时间间隔内最多执行一次时,请使用 `throttle`。它对于限制事件处理程序或 API 调用的频率很有用。

![等待时间为 50ms,在 0、20、40、60、80、300、320ms 调用时,throttle 默认在 0、50、110、300、350ms 执行,leading: false 时在 50、110、350ms 执行,trailing: false 时在 0、60、300ms 执行。](/assets/compat-throttle-edges.svg){.light-only}
![等待时间为 50ms,在 0、20、40、60、80、300、320ms 调用时,throttle 默认在 0、50、110、300、350ms 执行,leading: false 时在 50、110、350ms 执行,trailing: false 时在 0、60、300ms 执行。](/assets/compat-throttle-edges-dark.svg){.dark-only}

这是等待时间为 50ms 的示例。灰色竖线表示调用,绿色圆点表示执行。使用 `leading: false` 时不会在调用的瞬间执行,使用 `trailing: false` 时不会在等待时间过后执行。为了与 Lodash 保持一致,执行之间的间隔可能比 `wait` 更长,例如从 50ms 到 110ms。

```typescript
import { throttle } from 'es-toolkit/compat';

// 基本用法 - 每秒最多执行一次
const throttledLog = throttle(() => {
  console.log('事件发生!');
}, 1000);

// 使用选项的示例
const throttledScroll = throttle(handleScroll, 100, {
  leading: true, // 首次调用时立即执行
  trailing: false, // 最后一次调用后不执行
});

window.addEventListener('scroll', throttledScroll);
```

在处理快速发生的事件(如滚动或调整大小事件)时,这对于性能至关重要。

#### 参数

- `func` (`Function`): 要节流的函数。
- `wait` (`number`, 可选): 等待时间(毫秒)。默认值为 `0`。
- `options` (`ThrottleSettings`, 可选): 节流选项。
  - `leading` (`boolean`): 是否在首次调用时执行。默认值为 `true`。
  - `trailing` (`boolean`): 是否在最后一次调用后执行。默认值为 `true`。

#### 返回值

(`DebouncedFunc`): 返回节流函数。您可以使用 `cancel()` 方法取消待处理的执行。
