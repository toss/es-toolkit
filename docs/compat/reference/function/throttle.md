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

With `leading: false`, it doesn't run right away and runs at 50, 110, and 350 ms. With `trailing: false`, calls within 50 ms after a run are dropped, and the first call after that runs right away, so it runs at 0, 60, and 300 ms.

![When called at 0, 20, 40, 60, 80, 300, and 320 ms with a 50 ms wait, throttle runs at 0, 50, 110, 300, and 350 ms by default, at 50, 110, and 350 ms with leading: false, and at 0, 60, and 300 ms with trailing: false.](/assets/compat-throttle-edges.svg){.light-only}
![When called at 0, 20, 40, 60, 80, 300, and 320 ms with a 50 ms wait, throttle runs at 0, 50, 110, 300, and 350 ms by default, at 50, 110, and 350 ms with leading: false, and at 0, 60, and 300 ms with trailing: false.](/assets/compat-throttle-edges-dark.svg){.dark-only}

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
