# throttle

Limits a function to be executed at most once per specified time interval.

```typescript
const throttledFunc = throttle(func, throttleMs, options);
```

## Usage

### `throttle(func, throttleMs, options?)`

Use `throttle` when you want to limit function calls to a specific time interval. This is useful for optimizing performance when handling frequently occurring events like scrolling, resizing, or mouse movement.

If you keep calling it, the first call runs right away, and after that the function runs at a steady pace of once every `throttleMs` milliseconds, with the arguments of the most recent call. When you stop calling, the last call isn't dropped. It runs within `throttleMs` milliseconds, so you never miss the final value.

With a 50 ms interval, the call at 0 ms runs immediately. Calls keep coming, so the function runs again at 50 and 100 ms, each time with the latest arguments. The call at 300 ms starts a new interval, and the call at 320 ms runs at 350 ms. Gray bars mark calls, green dots mark executions, and dotted lines show which call supplies the arguments.

![With a 50 ms wait and calls at 0, 20, 40, 60, 80, 300, and 320 ms, throttle runs at 0, 50, 100, 300, and 350 ms.](/assets/throttle-timing.svg){.light-only}
![With a 50 ms wait and calls at 0, 20, 40, 60, 80, 300, and 320 ms, throttle runs at 0, 50, 100, 300, and 350 ms.](/assets/throttle-timing-dark.svg){.dark-only}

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

Use `edges` to choose when the function runs within each 50 ms interval. By default, the first call runs immediately, and the latest additional call runs at the end of the interval. With `['leading']`, only the first call runs. With `['trailing']`, the function waits until the interval ends and runs with the latest arguments. Gray bars mark calls, and green dots mark executions.

![When called at 0, 20, 40, 60, 80, 300, and 320 ms with a 50 ms wait, throttle runs at 0, 50, 100, 300, and 350 ms by default, at 0, 60, and 300 ms with edges: ['leading'], and at 50, 100, and 350 ms with edges: ['trailing'].](/assets/throttle-edges.svg){.light-only}
![When called at 0, 20, 40, 60, 80, 300, and 320 ms with a 50 ms wait, throttle runs at 0, 50, 100, 300, and 350 ms by default, at 0, 60, and 300 ms with edges: ['leading'], and at 50, 100, and 350 ms with edges: ['trailing'].](/assets/throttle-edges-dark.svg){.dark-only}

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
