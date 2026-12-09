# throttle

Limits a function to be executed at most once per specified time interval.

```typescript
const throttledFunc = throttle(func, throttleMs, options);
```

## Usage

### `throttle(func, throttleMs, options?)`

Use `throttle` when you want to limit function calls to a specific time interval. This is useful for optimizing performance when handling frequently occurring events like scrolling, resizing, or mouse movement.

Unlike `debounce`, throttle ensures the function is executed at least once during the specified time period.

If you keep calling it, the first call runs right away, and after that the function runs at a steady pace of once every `throttleMs` milliseconds, with the arguments of the most recent call. When you stop calling, the last call isn't dropped. It runs within `throttleMs` milliseconds, so you never miss the final value.

![When called at 0, 20, 40, 60, 80, 300, and 320 ms with a 50 ms wait, debounce runs at 130 and 370 ms, and throttle runs at 0, 50, 100, 300, and 350 ms.](/assets/debounce-vs-throttle.svg){.light-only}
![When called at 0, 20, 40, 60, 80, 300, and 320 ms with a 50 ms wait, debounce runs at 130 and 370 ms, and throttle runs at 0, 50, 100, 300, and 350 ms.](/assets/debounce-vs-throttle-dark.svg){.dark-only}

This example uses a 50 ms wait. Gray bars are calls, and green dots are executions. `debounce` runs once after the calls stop, while `throttle` keeps running at a steady pace while the calls continue. The dotted lines show that each execution uses the arguments of the most recent call.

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

You can adjust the leading and trailing options.

![When called at 0, 20, 40, 60, 80, 300, and 320 ms with a 50 ms wait, throttle runs at 0, 50, 100, 300, and 350 ms by default, at 0, 60, and 300 ms with edges: ['leading'], and at 50, 100, and 350 ms with edges: ['trailing'].](/assets/throttle-edges.svg){.light-only}
![When called at 0, 20, 40, 60, 80, 300, and 320 ms with a 50 ms wait, throttle runs at 0, 50, 100, 300, and 350 ms by default, at 0, 60, and 300 ms with edges: ['leading'], and at 50, 100, and 350 ms with edges: ['trailing'].](/assets/throttle-edges-dark.svg){.dark-only}

Gray bars are the same calls as above, and green dots are executions. By default, `throttle` runs both right when called and after 50 ms. With `['leading']`, it runs only right when called, and calls during the next 50 ms are dropped. With `['trailing']`, it doesn't run right away and runs only after 50 ms.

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
