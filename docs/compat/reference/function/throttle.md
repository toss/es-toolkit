# throttle (Lodash Compatibility)

::: warning Use `throttle` from `es-toolkit` instead

Use faster, more modern [throttle](../../../reference/function/throttle.md) from `es-toolkit` instead.

:::

Limits function calls to execute at most once per specified time interval.

```typescript
const throttledFunc = throttle(func, wait, options);
```

## Usage

### `throttle(func, wait, options)`

Use `throttle` when you want to limit function calls to execute at most once per specified time interval. It's useful for limiting the frequency of event handlers or API calls.

For example, say you throttle a function with a 50 ms `wait`. If calls come from 0 to 80 ms and from 300 to 320 ms as shown below, the function runs at 0, 50, 110, 300, and 350 ms.

![When called at 0, 20, 40, 60, 80, 300, and 320 ms with a 50 ms wait, throttle runs at 0, 50, 110, 300, and 350 ms.](/assets/compat-throttle-timing.svg){.light-only}
![When called at 0, 20, 40, 60, 80, 300, and 320 ms with a 50 ms wait, throttle runs at 0, 50, 110, 300, and 350 ms.](/assets/compat-throttle-timing-dark.svg){.dark-only}

Use the `leading` and `trailing` options to change when the function runs. Both are `true` by default.

With `leading: false`, it doesn't run right when called. Instead, it waits 50 ms and runs with the most recent call, at 50, 110, and 350 ms. The call at 0 ms starts a 50 ms wait, and at 50 ms the function runs with the call made at 40 ms. The next wait starts from the next call, made at 60 ms, so it runs at 110 ms with the call made at 80 ms. The calls from 300 ms run once at 350 ms with the call made at 320 ms.

![When called at 0, 20, 40, 60, 80, 300, and 320 ms with a 50 ms wait, throttle with leading: false runs at 50, 110, and 350 ms.](/assets/compat-throttle-leading-false.svg){.light-only}
![When called at 0, 20, 40, 60, 80, 300, and 320 ms with a 50 ms wait, throttle with leading: false runs at 50, 110, and 350 ms.](/assets/compat-throttle-leading-false-dark.svg){.dark-only}

With `trailing: false`, it runs only right when called, at 0, 60, and 300 ms. After running at 0 ms, it waits until 50 ms and drops the calls made at 20 and 40 ms in the meantime. The call at 60 ms is the first new call after the wait, so it runs right away. For the same reason, the calls at 80 and 320 ms are dropped, so the last call never runs.

![When called at 0, 20, 40, 60, 80, 300, and 320 ms with a 50 ms wait, throttle with trailing: false runs at 0, 60, and 300 ms.](/assets/compat-throttle-trailing-false.svg){.light-only}
![When called at 0, 20, 40, 60, 80, 300, and 320 ms with a 50 ms wait, throttle with trailing: false runs at 0, 60, and 300 ms.](/assets/compat-throttle-trailing-false-dark.svg){.dark-only}

In code, wrap a function with `throttle` and pass `leading` or `trailing` in the options when needed. In the example below, `throttledLog` runs at most once per second. `throttledScroll` runs right away on a scroll event, at most once per 100 ms, and skips the run at the end.

```typescript
import { throttle } from 'es-toolkit/compat';

// Basic usage - execute at most once per second
const throttledLog = throttle(() => {
  console.log('Event occurred!');
}, 1000);

// Example with options
const throttledScroll = throttle(handleScroll, 100, {
  leading: true, // Execute immediately on first call
  trailing: false, // Don't execute on last call
});

window.addEventListener('scroll', throttledScroll);
```

It's essential for performance when handling rapidly occurring events like scroll or resize events.

#### Parameters

- `func` (`Function`): The function to throttle.
- `wait` (`number`, optional): The wait time in milliseconds. Default is `0`.
- `options` (`ThrottleSettings`, optional): Throttling options.
  - `leading` (`boolean`): Whether to execute on the first call. Default is `true`.
  - `trailing` (`boolean`): Whether to execute after the last call. Default is `true`.

#### Returns

(`DebouncedFunc`): Returns the throttled function. You can cancel pending executions with the `cancel()` method.
