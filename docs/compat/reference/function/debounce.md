# debounce (Lodash Compatibility)

::: warning Use [`debounce`](../../../reference/function/debounce.md) from `es-toolkit`

This `debounce` function has overhead due to complex `maxWait` handling and Lodash-compatible option structure.

Instead, use the faster and more modern [`debounce`](../../../reference/function/debounce.md) from `es-toolkit`.

:::

Creates a debounced function that delays invoking the provided function until after `wait` milliseconds have elapsed since the last time it was invoked.

```typescript
const debouncedFunction = debounce(func, wait, options);
```

## Usage

### `debounce(func, wait, options)`

Use `debounce` when you want to delay function invocation. It's useful for preventing excessive calls in search inputs, scroll events, button clicks, etc.

Wrap a function with `debounce` and call the wrapped function as usual. In the example below, the function is called three times within 300 ms, so the first two calls never run, and it runs only once with `'Angular'` 300 ms after the last call.

```typescript
import { debounce } from 'es-toolkit/compat';

const searchFunction = debounce(query => {
  console.log('Searching:', query);
}, 300);

// Call it several times in a row within 300ms
searchFunction('React');
searchFunction('Vue');
searchFunction('Angular');
// Only 'Searching: Angular' is logged after 300ms
```

Compared with `debounce` from the main library, this function follows Lodash: you choose when it runs with the `leading` and `trailing` options, and it also supports the `maxWait` option. The main library expresses the same setting with a single `edges` array. Both functions below run only when the calls start.

```typescript
// compat version (Lodash compatible, additional options like maxWait)
import { debounce } from 'es-toolkit/compat';
const debouncedCompat = debounce(func, 300, {
  leading: true,
  trailing: false,
});

// Main library version (faster, simpler)
import { debounce } from 'es-toolkit';
const debouncedMain = debounce(func, 300, {
  edges: ['leading'],
});
```

Use the `leading` and `trailing` options to change when the function runs. When only `trailing` is `true`, as by default, it runs after the calls stop and the wait time passes. When only `leading` is `true`, it runs right away on the first call, and the calls that follow within the wait time are ignored. When both are `true`, it runs right away on the first call, and if it was called again within the wait time, it runs once more after the calls stop.

```typescript
import { debounce } from 'es-toolkit/compat';

const func = () => console.log('Executed');

// Runs right away on the first call and ignores the calls that follow
const leadingDebounce = debounce(func, 1000, { leading: true, trailing: false });
leadingDebounce(); // Logs 'Executed' right away
leadingDebounce(); // Ignored

// Runs 1 second after the calls stop
const trailingDebounce = debounce(func, 1000, { trailing: true });
trailingDebounce();
trailingDebounce(); // Cancels the previous timer and waits 1 second again
// Logs 'Executed' after 1 second

// Runs right away on the first call, and once more after the calls stop
const bothDebounce = debounce(func, 1000, {
  leading: true,
  trailing: true,
});
bothDebounce(); // Logs 'Executed' right away
bothDebounce();
// Logs 'Executed' once more after 1 second
```

Use `maxWait` to make sure the function runs even while calls keep coming. For example, with a 100 ms `wait` and a call every 60 ms from 0 to 180 ms, the function doesn't run until 280 ms, after the calls stop. With `maxWait: 150`, it also runs at 150 ms, while the calls are still coming.

![When called at 0, 60, 120, and 180 ms with a 100 ms wait, debounce runs only at 280 ms, and with maxWait: 150 it also runs at 150 ms.](/assets/debounce-max-wait.svg){.light-only}
![When called at 0, 60, 120, and 180 ms with a 100 ms wait, debounce runs only at 280 ms, and with maxWait: 150 it also runs at 150 ms.](/assets/debounce-max-wait-dark.svg){.dark-only}

The example below calls the function every 100 ms. With only a 500 ms `wait`, it would never run while the calls continue, but because `maxWait` is 2000 ms, it prints a log every 2 seconds.

```typescript
import { debounce } from 'es-toolkit/compat';

// Guarantees execution at least every 2 seconds
const debouncedWithMaxWait = debounce(() => console.log('Saved'), 500, { maxWait: 2000 });

// Even with rapid consecutive calls, executes every 2 seconds
setInterval(() => {
  debouncedWithMaxWait();
}, 100); // Calls every 100ms but logs "Saved" every 2 seconds
```

The debounced function has `cancel` and `flush` methods. `cancel` cancels the pending call, and `flush` runs the pending call right away. In the example below, the first call is canceled with `cancel` and never runs, and the second call runs right away with `flush` instead of waiting 1 second.

```typescript
import { debounce } from 'es-toolkit/compat';

const debouncedFunc = debounce(() => {
  console.log('Executed');
}, 1000);

// Cancel the pending call
debouncedFunc();
debouncedFunc.cancel();

// Run the pending call right away
debouncedFunc();
debouncedFunc.flush(); // Logs 'Executed' right away
```

It's useful for merging a burst of events into a single task, such as calling a search API as the user types. The example below searches only once, with the last input value, 300 ms after the typing stops.

```typescript
import { debounce } from 'es-toolkit/compat';

const searchInput = document.getElementById('search');

// Searches 300ms after the typing stops
const debouncedSearch = debounce(query => {
  console.log('API call:', query);
}, 300);

searchInput.addEventListener('input', e => {
  debouncedSearch(e.target.value);
});
```

#### Parameters

- `func` (`Function`): The function to debounce.
- `wait` (`number`, optional): The number of milliseconds to delay. Defaults to `0`.
- `options` (`DebounceSettings`, optional): An options object.
  - `leading` (`boolean`): If `true`, executes the function at the start of the delay. Defaults to `false`.
  - `trailing` (`boolean`): If `true`, executes the function at the end of the delay. Defaults to `true`.
  - `maxWait` (`number`): The maximum time the function execution can be delayed. Defaults to `Infinity`.

#### Returns

(`DebouncedFunc`): Returns the debounced function. It includes `cancel()` and `flush()` methods.
