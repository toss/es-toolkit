# before (Lodash Compatibility)

::: warning Use [`before`](../../../reference/function/before.md) from `es-toolkit`

This `before` function operates slower due to complex type validation and integer conversion handling.

Instead, use the faster and more modern [before](../../../reference/function/before.md) from `es-toolkit`.

:::

Creates a function that executes the original function up to a specified number of times, then returns the last result for subsequent calls.

```typescript
const limitedFunction = before(n, func);
```

## Usage

### `before(n, func)`

Use `before` when you want to restrict a function to execute only up to a certain number of times. This is useful for limiting function call counts or when you want to execute a function only during the initial setup phase.

Pass `before` a count `n` and a function, and it creates a new function that runs the original function at most `n - 1` times. In the example below, `n` is 3, so only the first two calls increment `count`, and from the third call onward it keeps returning the last result, `2`.

```typescript
import { before } from 'es-toolkit/compat';

let count = 0;
const beforeThree = before(3, () => ++count);

// The first two calls run the original function
console.log(beforeThree()); // 1
console.log(beforeThree()); // 2

// From the third call onward, it returns the last result
console.log(beforeThree()); // 2
console.log(beforeThree()); // 2
```

Arguments passed to the new function are forwarded to the original function as is. Once the call limit is used up, the original function doesn't run, even if you pass different arguments. In the example below, the third call passes `'multiply'`, but nothing is calculated and it returns `6`, the result of the second call.

```typescript
import { before } from 'es-toolkit/compat';

const limitedCalculator = before(3, (operation, a, b) => {
  return operation === 'add' ? a + b : a - b;
});

// Arguments are forwarded to the original function as is
console.log(limitedCalculator('add', 5, 3)); // 8
console.log(limitedCalculator('subtract', 10, 4)); // 6

// The call limit is used up, so it returns the last result
console.log(limitedCalculator('multiply', 7, 2)); // 6
```

If `n` is 0 or 1, the original function never runs. In that case, the new function always returns `undefined`.

```typescript
import { before } from 'es-toolkit/compat';

const neverCalled = before(0, () => 'result');
const alsoNeverCalled = before(1, () => 'result');

// The original function never runs, so it returns undefined
console.log(neverCalled()); // undefined
console.log(alsoNeverCalled()); // undefined
```

You can also build the same thing yourself with a closure instead of `before`. Keep the call count and the last result in variables, and run the original function only while the count is less than `limit - 1`.

```typescript
import { before } from 'es-toolkit/compat';

// Using before
const beforeThree = before(3, myFunction);

// Building it yourself with a closure
function createBefore(limit, callback) {
  let callCount = 0;
  let lastResult;

  return function (...args) {
    if (callCount < limit - 1) {
      lastResult = callback.apply(this, args);
      callCount++;
    }
    return lastResult;
  };
}

const beforeThreeAlternative = createBefore(3, myFunction);
```

`before` is useful for work that should run only once at the start, such as initialization. If you pass 2 as `n`, the original function runs only on the first call, and later calls return the first result as is.

```typescript
import { before } from 'es-toolkit/compat';

const initialize = before(2, () => {
  console.log('Initializing database...');
  return 'Initialization complete';
});

function query(sql) {
  initialize();
  return `Query executed: ${sql}`;
}

// Initialization runs only on the first query
query('SELECT * FROM users'); // Logs 'Initializing database...'
query('SELECT * FROM products'); // Doesn't run initialization again
```

#### Parameters

- `n` (`number`): The maximum number of times to execute the function. It executes up to n-1 times, and from the nth call onwards, returns the last result.
- `func` (`Function`): The function to restrict.

#### Returns

(`Function`): Returns a new function that executes the original function up to the specified number of times, and thereafter returns the last result.
