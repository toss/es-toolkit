# throttle

Limits a function to be executed at most once per specified time interval.

```typescript
const throttledFunc = throttle(func, throttleMs, options);
```

## Usage

### `throttle(func, throttleMs, options?)`

Use `throttle` when you want to limit function calls to a specific time interval. This is useful for optimizing performance when handling frequently occurring events like scrolling, resizing, or mouse movement.

If you keep calling it, the first call runs right away, and after that the function runs at a steady pace of once every `throttleMs` milliseconds, with the arguments of the most recent call. When you stop calling, the last call isn't dropped. It runs within `throttleMs` milliseconds, so you never miss the final value.

For example, say you throttle a function with a 50 ms interval. If calls keep coming from 0 to 80 ms as shown below, the function runs at 0, 50, and 100 ms. Likewise, if calls come from 300 to 320 ms, it runs at 300 and 350 ms.

![With a 50 ms wait and calls at 0, 20, 40, 60, 80, 300, and 320 ms, throttle runs at 0, 50, 100, 300, and 350 ms.](/assets/throttle-timing.svg){.light-only}
![With a 50 ms wait and calls at 0, 20, 40, 60, 80, 300, and 320 ms, throttle runs at 0, 50, 100, 300, and 350 ms.](/assets/throttle-timing-dark.svg){.dark-only}

In code, wrap a function with `throttle` and call the wrapped function as usual. In the example below, the first call prints a log right away, and the calls made during the next second run once, 1 second later, with the most recent call. You can limit scroll handlers or search requests the same way.

```typescript
import { throttle } from 'es-toolkit/function';

// Basic usage (execute at most once per second)
const throttledLog = throttle(() => {
  console.log('Function executed!');
}, 1000);

// First call: executes immediately
throttledLog(); // Logs 'Function executed!'

// Additional calls within 1 second: ignored
throttledLog();
throttledLog();

// After 1 second, the last call executes as trailing

// Scroll event optimization
const handleScroll = throttle(() => {
  console.log('Scroll position:', window.scrollY);
}, 100); // At most once per 100ms

window.addEventListener('scroll', handleScroll);

// API call optimization
const searchThrottled = throttle(async (query: string) => {
  const results = await fetch(`/api/search?q=${query}`);
  console.log('Search results:', await results.json());
}, 300);

// Even if called on every input, actual search executes only every 300ms
searchThrottled('hello');
searchThrottled('hello w');
searchThrottled('hello world');
```

Use `edges` to change when the function runs. The default, `['leading', 'trailing']`, runs both right when called and after the wait, as shown above.

With `['leading']`, it runs only right when called, at 0, 60, and 300 ms. After running at 0 ms, it waits until 50 ms and drops the calls made at 20 and 40 ms in the meantime. The call at 60 ms is the first new call after the wait, so it runs right away. For the same reason, the calls at 80 and 320 ms are dropped, so the last call never runs.

![When called at 0, 20, 40, 60, 80, 300, and 320 ms with a 50 ms wait, throttle with edges: ['leading'] runs at 0, 60, and 300 ms.](/assets/throttle-leading.svg){.light-only}
![When called at 0, 20, 40, 60, 80, 300, and 320 ms with a 50 ms wait, throttle with edges: ['leading'] runs at 0, 60, and 300 ms.](/assets/throttle-leading-dark.svg){.dark-only}

With `['trailing']`, it doesn't run right when called. Instead, it waits 50 ms and runs with the most recent call, at 50, 100, and 350 ms. The call at 0 ms starts a 50 ms wait, and at 50 ms the function runs with the most recent call, made at 40 ms. Then it waits again and runs at 100 ms with the call made at 80 ms. Likewise, the calls from 300 ms run once at 350 ms with the call made at 320 ms.

![When called at 0, 20, 40, 60, 80, 300, and 320 ms with a 50 ms wait, throttle with edges: ['trailing'] runs at 50, 100, and 350 ms.](/assets/throttle-trailing.svg){.light-only}
![When called at 0, 20, 40, 60, 80, 300, and 320 ms with a 50 ms wait, throttle with edges: ['trailing'] runs at 50, 100, and 350 ms.](/assets/throttle-trailing-dark.svg){.dark-only}

The example below uses a 1-second interval. `leadingOnly` runs only the first call right away and ignores the two calls that follow. `trailingOnly` doesn't run right away and runs once after 1 second.

```typescript
import { throttle } from 'es-toolkit/function';

// Enable only leading (execute only at start)
const leadingOnly = throttle(() => console.log('Leading only'), 1000, { edges: ['leading'] });

// Enable only trailing (execute only at end)
const trailingOnly = throttle(() => console.log('Trailing only'), 1000, { edges: ['trailing'] });

leadingOnly(); // Executes immediately
leadingOnly(); // Ignored
leadingOnly(); // Ignored

trailingOnly(); // Does not execute immediately
trailingOnly(); // Ignored
trailingOnly(); // Executes after 1 second
```

You can also control it manually.

```typescript
import { throttle } from 'es-toolkit/function';

const throttledFunc = throttle(() => console.log('executed'), 1000);

throttledFunc(); // Executes immediately
throttledFunc(); // Waiting

// Immediately process pending execution (won't run again for 1 second)
// Does nothing if no execution is pending
throttledFunc.flush();

// Cancel pending execution (the next call runs immediately)
throttledFunc.cancel();
```

#### Parameters

- `func` (`F`): The function to throttle.
- `throttleMs` (`number`): The time interval (in milliseconds) to throttle execution.
- `options` (`ThrottleOptions`, optional): Additional options.
  - `signal` (`AbortSignal`, optional): A signal that can cancel function execution.
  - `edges` (`Array<'leading' | 'trailing'>`, optional): Determines when to execute the function. Defaults to `['leading', 'trailing']`.

#### Returns

(`ThrottledFunction<F>`): Returns a new throttled function with `cancel` and `flush` methods.
