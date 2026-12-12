# delay (Lodash Compatibility)

::: warning Use `setTimeout`

This `delay` function is a simple wrapper around `setTimeout`, but has slight overhead due to additional type validation and number conversion.

Use the faster and standard `setTimeout` directly instead.

:::

Sets a timer to execute a function after a specified amount of time.

```typescript
const timerId = delay(func, wait, ...args);
```

## Usage

### `delay(func, wait, ...args)`

Use `delay` when you want to defer function execution by a specific amount of time. It's useful for animation timing, delaying user feedback, or scheduling asynchronous operations.

Pass `delay` the function to run and the number of milliseconds to wait, and it runs the function after that time has passed. Any arguments from the third one onward are passed to the function as is when it runs.

```typescript
import { delay } from 'es-toolkit/compat';

// Runs the function after 1 second
delay(() => {
  console.log('Executed after 1 second');
}, 1000);

// Runs the function after 2 seconds with 'John Doe' and 30 as arguments
delay(
  (name, age) => {
    console.log(`Hello, ${name}, age ${age}!`);
  },
  2000,
  'John Doe',
  30
);
// Logs 'Hello, John Doe, age 30!' after 2 seconds
```

`delay` takes the function, the wait time, and the arguments in the same order as `setTimeout`. So you can switch to `setTimeout` directly by just changing the name, or wrap the call in an arrow function instead of passing arguments.

```typescript
import { delay } from 'es-toolkit/compat';

// Using delay
const timerId1 = delay(myFunction, 1000, 'arg1', 'arg2');

// Using setTimeout directly
const timerId2 = setTimeout(myFunction, 1000, 'arg1', 'arg2');

// Wrapping the call in an arrow function and passing it to setTimeout
const timerId3 = setTimeout(() => myFunction('arg1', 'arg2'), 1000);
```

The value `delay` returns is the same timer ID that `setTimeout` returns. Pass it to `clearTimeout` before the function runs to cancel it.

```typescript
import { delay } from 'es-toolkit/compat';

const timerId = delay(() => {
  console.log('Auto-saved');
}, 5000);

// Cancels the timer before it runs
clearTimeout(timerId);
// 'Auto-saved' is never logged
```

#### Parameters

- `func` (`Function`): The function to execute after the delay.
- `wait` (`number`): The number of milliseconds to delay.
- `...args` (`Array<any>`): The arguments to pass to the function when it executes.

#### Returns

(`number`): Returns the timer ID. Can be canceled with `clearTimeout()`.
