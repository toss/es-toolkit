# throttle (Lodash 兼容性)

::: warning 请使用 `es-toolkit` 的 `throttle`

请改用更快、更现代的 `es-toolkit` 的 [throttle](../../../reference/function/throttle.md)。

:::

限制函数调用,使其在指定时间间隔内最多执行一次。

```typescript
const throttledFunc = throttle(func, wait, options);
```

## 用法

### `throttle(func, wait, options)`

当您想限制函数调用在指定时间间隔内最多执行一次时,请使用 `throttle`。它对于限制事件处理程序或 API 调用的频率很有用。

例如,假设将 `wait` 设为 50ms 对函数进行 `throttle`。如下所示,在 0~80ms 和 300~320ms 持续调用时,函数会在 0ms、50ms、110ms、300ms、350ms 执行。

![等待时间为 50ms,在 0、20、40、60、80、300、320ms 调用时,throttle 在 0、50、110、300、350ms 执行。](/assets/compat-throttle-timing.svg){.light-only}
![等待时间为 50ms,在 0、20、40、60、80、300、320ms 调用时,throttle 在 0、50、110、300、350ms 执行。](/assets/compat-throttle-timing-dark.svg){.dark-only}

可以通过 `leading` 和 `trailing` 选项改变函数执行的时机。两者的默认值都是 `true`。

使用 `leading: false` 时不会在调用的瞬间执行,而是等待 50ms 后以最近一次调用执行,即在 50ms、110ms、350ms 执行。0ms 的调用到来后会等待到 50ms,然后以 40ms 的调用执行。下一次等待从下一个调用 60ms 开始,所以在 110ms 以 80ms 的调用执行。从 300ms 开始的调用也会在 350ms 以 320ms 的调用执行一次。

![等待时间为 50ms,在 0、20、40、60、80、300、320ms 调用时,leading: false 的 throttle 在 50、110、350ms 执行。](/assets/compat-throttle-leading-false.svg){.light-only}
![等待时间为 50ms,在 0、20、40、60、80、300、320ms 调用时,leading: false 的 throttle 在 50、110、350ms 执行。](/assets/compat-throttle-leading-false-dark.svg){.dark-only}

使用 `trailing: false` 时只在调用的瞬间执行,即在 0ms、60ms、300ms 执行。0ms 执行后会等待到 50ms,期间到来的 20ms 和 40ms 的调用会被丢弃。等待结束后第一个新调用是 60ms 的调用,所以此时会立即执行。同样,80ms 和 320ms 的调用也会被丢弃,因此最后一次调用不会执行。

![等待时间为 50ms,在 0、20、40、60、80、300、320ms 调用时,trailing: false 的 throttle 在 0、60、300ms 执行。](/assets/compat-throttle-trailing-false.svg){.light-only}
![等待时间为 50ms,在 0、20、40、60、80、300、320ms 调用时,trailing: false 的 throttle 在 0、60、300ms 执行。](/assets/compat-throttle-trailing-false-dark.svg){.dark-only}

在代码中,用 `throttle` 包装函数,需要时在选项中传入 `leading` 或 `trailing`。在下面的示例中,`throttledLog` 每秒最多执行一次。`throttledScroll` 在滚动事件到来时立即执行,每 100ms 最多一次,结束时不会再执行。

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
