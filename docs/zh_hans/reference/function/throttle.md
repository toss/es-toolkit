# throttle

限制函数在指定时间内最多执行一次。

```typescript
const throttledFunc = throttle(func, throttleMs, options);
```

## 用法

### `throttle(func, throttleMs, options?)`

当您想要限制函数调用的时间间隔时,请使用 `throttle`。这在处理频繁发生的事件(如滚动、调整大小、鼠标移动)时优化性能很有用。

持续调用时,第一次调用会立即执行,之后函数会以每 `throttleMs` 毫秒一次的固定间隔执行,并使用最近一次调用的参数。停止调用后,最后一次调用也不会被丢弃,而是在 `throttleMs` 毫秒内执行,因此不会漏掉最后的值。

例如,假设以 50ms 的执行间隔对函数进行 `throttle`。如下所示,在 0~80ms 持续调用时,函数会在 0ms、50ms、100ms 执行。同样,在 300~320ms 持续调用时,函数会在 300ms 和 350ms 执行。

![等待时间为 50ms,在 0、20、40、60、80、300、320ms 调用时,throttle 在 0、50、100、300、350ms 执行。](/assets/throttle-timing.svg){.light-only}
![等待时间为 50ms,在 0、20、40、60、80、300、320ms 调用时,throttle 在 0、50、100、300、350ms 执行。](/assets/throttle-timing-dark.svg){.dark-only}

在代码中,用 `throttle` 包装函数,然后像平常一样调用包装后的函数。在下面的示例中,第一次调用会立即输出日志,之后 1 秒内的调用会在 1 秒后以最近一次调用执行一次。减少滚动事件或搜索请求时也可以这样使用。

```typescript
import { throttle } from 'es-toolkit/function';

// 基本用法 (每秒最多执行一次)
const throttledLog = throttle(() => {
  console.log('函数执行了!');
}, 1000);

// 第一次调用: 立即执行
throttledLog(); // 输出 '函数执行了!'

// 1 秒内的额外调用: 被忽略
throttledLog();
throttledLog();

// 1 秒后最后一次调用作为 trailing 执行

// 优化滚动事件
const handleScroll = throttle(() => {
  console.log('滚动位置:', window.scrollY);
}, 100); // 每 100ms 最多一次

window.addEventListener('scroll', handleScroll);

// 优化 API 调用
const searchThrottled = throttle(async (query: string) => {
  const results = await fetch(`/api/search?q=${query}`);
  console.log('搜索结果:', await results.json());
}, 300);

// 即使每次输入都调用,也只每 300ms 执行一次实际搜索
searchThrottled('hello');
searchThrottled('hello w');
searchThrottled('hello world');
```

可以通过 `edges` 改变函数执行的时机。默认值 `['leading', 'trailing']` 如上所示,在调用的瞬间和等待之后都会执行。

使用 `['leading']` 时只在调用的瞬间执行,即在 0ms、60ms、300ms 执行。0ms 执行后会等待到 50ms,期间到来的 20ms 和 40ms 的调用会被丢弃。等待结束后第一个新调用是 60ms 的调用,所以此时会立即执行。同样,80ms 和 320ms 的调用也会被丢弃,因此最后一次调用不会执行。

![等待时间为 50ms,在 0、20、40、60、80、300、320ms 调用时,edges: ['leading'] 的 throttle 在 0、60、300ms 执行。](/assets/throttle-leading.svg){.light-only}
![等待时间为 50ms,在 0、20、40、60、80、300、320ms 调用时,edges: ['leading'] 的 throttle 在 0、60、300ms 执行。](/assets/throttle-leading-dark.svg){.dark-only}

使用 `['trailing']` 时不会在调用的瞬间执行,而是等待 50ms 后以最近一次调用执行,即在 50ms、100ms、350ms 执行。0ms 的调用到来后会等待到 50ms,然后以期间最近的 40ms 的调用执行。接着再次等待,在 100ms 以 80ms 的调用执行。从 300ms 开始的调用也一样,在 350ms 以 320ms 的调用执行一次。

![等待时间为 50ms,在 0、20、40、60、80、300、320ms 调用时,edges: ['trailing'] 的 throttle 在 50、100、350ms 执行。](/assets/throttle-trailing.svg){.light-only}
![等待时间为 50ms,在 0、20、40、60、80、300、320ms 调用时,edges: ['trailing'] 的 throttle 在 50、100、350ms 执行。](/assets/throttle-trailing-dark.svg){.dark-only}

下面的示例将间隔设为 1 秒。`leadingOnly` 只立即执行第一次调用,并忽略之后的两次调用。`trailingOnly` 不会立即执行,而是在 1 秒后执行一次。

```typescript
import { throttle } from 'es-toolkit/function';

// 只启用 leading (只在开始时执行)
const leadingOnly = throttle(() => console.log('Leading only'), 1000, { edges: ['leading'] });

// 只启用 trailing (只在结束时执行)
const trailingOnly = throttle(() => console.log('Trailing only'), 1000, { edges: ['trailing'] });

leadingOnly(); // 立即执行
leadingOnly(); // 被忽略
leadingOnly(); // 被忽略

trailingOnly(); // 不会立即执行
trailingOnly(); // 被忽略
trailingOnly(); // 1 秒后执行
```

也可以手动控制。

```typescript
import { throttle } from 'es-toolkit/function';

const throttledFunc = throttle(() => console.log('执行了'), 1000);

throttledFunc(); // 立即执行
throttledFunc(); // 等待中

// 立即处理等待中的执行 (之后 1 秒内不会再次执行)
// 如果没有等待中的执行,则什么也不做
throttledFunc.flush();

// 取消等待中的执行 (下一次调用会立即执行)
throttledFunc.cancel();
```

#### 参数

- `func` (`F`): 要限制执行的函数。
- `throttleMs` (`number`): 限制执行的时间间隔(毫秒)。
- `options` (`ThrottleOptions`, 可选): 额外选项。
  - `signal` (`AbortSignal`, 可选): 可以取消函数执行的信号。
  - `edges` (`Array<'leading' | 'trailing'>`, 可选): 决定函数执行时机。默认值为 `['leading', 'trailing']`。

#### 返回值

(`ThrottledFunction<F>`): 返回执行被限制的新函数。包含 `cancel` 和 `flush` 方法。
