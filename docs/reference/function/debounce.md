# debounce

Creates a debounced function that delays the invocation of a function.

```typescript
const debouncedFunc = debounce(func, debounceMs, options);
```

## Usage

### `debounce(func, debounceMs, options)`

Use `debounce` when you want to combine consecutive calls into one. The debounced function executes after the specified time has passed since the last call. This is useful for handling rapid events like search input or window resizing.

For example, say you debounce a function with a 50 ms wait. If calls keep coming from 0 to 80 ms as shown below, the function runs once at 130 ms, 50 ms after the last call. Likewise, if calls come from 300 to 320 ms, it runs once at 370 ms.

![With a 50 ms wait and calls at 0, 20, 40, 60, 80, 300, and 320 ms, debounce runs at 130 and 370 ms.](/assets/debounce-timing.svg){.light-only}
![With a 50 ms wait and calls at 0, 20, 40, 60, 80, 300, and 320 ms, debounce runs at 130 and 370 ms.](/assets/debounce-timing-dark.svg){.dark-only}

In code, wrap a function with `debounce` and call the wrapped function as usual. In the example below, the log is printed 1 second after the last call. `cancel` drops the waiting execution, and `flush` runs it right away.

```typescript
import { debounce } from 'es-toolkit/function';

const debouncedFunction = debounce(() => {
  console.log('executed');
}, 1000);

// Logs 'executed' if not called again within 1 second
debouncedFunction();

// Cancels the previous call
debouncedFunction.cancel();

// Immediately executes the pending function
debouncedFunction.flush();
```

This can be useful for calling heavy APIs in response to user input, such as search.

```typescript
const searchInput = document.getElementById('search');
const searchResults = debounce(async (query: string) => {
  const results = await fetchSearchResults(query);
  displayResults(results);
}, 300);

searchInput.addEventListener('input', e => {
  searchResults(e.target.value);
});
```

You can cancel debounced function calls using [`AbortSignal`](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal).

```typescript
const controller = new AbortController();
const debouncedWithSignalFunction = debounce(
  () => {
    console.log('Function executed');
  },
  1000,
  { signal: controller.signal }
);

// Logs 'executed' if not called again within 1 second
debouncedWithSignalFunction();

// Cancels the debounce function call
controller.abort();
```

Use `edges` to change when the function runs. With the calls from the earlier example (0 to 80 ms and 300 to 320 ms), the default runs at 130 and 370 ms, 50 ms after the calls stop. With `['leading']`, it runs right away when the calls start, at 0 and 300 ms. With `['leading', 'trailing']`, it does both and runs at 0, 130, 300, and 370 ms.

![When called at 0, 20, 40, 60, 80, 300, and 320 ms with a 50 ms wait, debounce runs at 130 and 370 ms by default, at 0 and 300 ms with edges: ['leading'], and at 0, 130, 300, and 370 ms with edges: ['leading', 'trailing'].](/assets/debounce-edges.svg){.light-only}
![When called at 0, 20, 40, 60, 80, 300, and 320 ms with a 50 ms wait, debounce runs at 130 and 370 ms by default, at 0 and 300 ms with edges: ['leading'], and at 0, 130, 300, and 370 ms with edges: ['leading', 'trailing'].](/assets/debounce-edges-dark.svg){.dark-only}

#### Parameters

- `func` (`F`): The function to create a debounced function from.
- `debounceMs`(`number`): The number of milliseconds to delay.
- `options` (`DebounceOptions`, optional): An options object.
  - `signal` (`AbortSignal`, optional): An optional `AbortSignal` to cancel the debounced function.
  - `edges` (`Array<'leading' | 'trailing'>`, optional): An array indicating when to execute the original function. Defaults to `['trailing']`.
    - If `'leading'` is included, the original function is executed immediately on the first call to the debounced function.
    - If `'trailing'` is included, the original function is executed after `debounceMs` milliseconds have passed since the last call to the debounced function.
    - If both `'leading'` and `'trailing'` are included, the original function is called at both the start and end of the delay. However, the debounced function must be called at least twice within `debounceMs` milliseconds for this to happen, as a single call to the debounced function cannot trigger the original function twice.

#### Returns

(`DebouncedFunction<F>`): A debounced function with the following methods:

- `cancel()`: Cancels the scheduled invocation.
- `flush()`: Immediately executes the pending function.
- `schedule()`: Reschedules the function execution.
