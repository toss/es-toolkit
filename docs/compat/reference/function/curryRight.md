# curryRight (Lodash Compatibility)

::: warning Use `es-toolkit`'s [`curryRight`](../../../reference/function/curryRight.md) or manual closures instead

This `curryRight` function operates slowly due to complex placeholder handling, arity validation, and argument composition logic.

If you don't need placeholders, use the faster `es-toolkit`'s [`curryRight`](../../../reference/function/curryRight.md) or simple closures instead.

:::

Curries a function from right to left, creating a function that accepts arguments one at a time or several at a time, starting from the last argument.

```typescript
const curriedFunction = curryRight(func, arity);
```

## Usage

### `curryRight(func, arity)`

Use `curryRight` when you want to curry a function from right to left and partially apply arguments starting from the last one. Unlike regular `curry`, it processes arguments starting from the last one first.

Each argument you pass later is placed to the left of the arguments you passed before. When you pass several arguments at once, they go in as-is, in the order you passed them. That's why, in the example below, `curriedSubtract(1)(2)(5)` calls `subtract(5, 2, 1)` and `curriedSubtract(1)(2, 5)` calls `subtract(2, 5, 1)`.

```typescript
import { curryRight } from 'es-toolkit/compat';

function subtract(a, b, c) {
  return a - b - c;
}

const curriedSubtract = curryRight(subtract);

// Fills from the last argument
console.log(curriedSubtract(1)(2)(5)); // 5 - 2 - 1 = 2
console.log(curriedSubtract(1, 2)(5)); // 5 - 1 - 2 = 2
console.log(curriedSubtract(1)(2, 5)); // 2 - 5 - 1 = -4
console.log(curriedSubtract(1, 2, 5)); // 1 - 2 - 5 = -6
```

`curry` fills arguments from the first one, and `curryRight` fills them from the last one. In the example below, both functions call the same `divide(12, 3, 2)`, but the arguments are passed in the opposite order.

```typescript
import { curry, curryRight } from 'es-toolkit/compat';

function divide(a, b, c) {
  return a / b / c;
}

// Fills from the first argument
const leftCurried = curry(divide);
console.log(leftCurried(12)(3)(2)); // 12 / 3 / 2 = 2

// Fills from the last argument
const rightCurried = curryRight(divide);
console.log(rightCurried(2)(3)(12)); // 12 / 3 / 2 = 2
```

Compared with `curryRight` from the main library, this function can take several arguments at once and also supports `curryRight.placeholder`. The main library's `curryRight` takes only one argument at a time, so if you call it like `curriedMain(1, 2)`, the `2` is ignored.

```typescript
// compat version (flexible but slow)
import { curryRight } from 'es-toolkit/compat';
const curriedCompat = curryRight(subtract);
curriedCompat(1, 2)(5); // 5 - 1 - 2 = 2
curriedCompat(1)(curryRight.placeholder, 3)(2); // 2 - 3 - 1 = -2

// Main library version (faster, takes one argument at a time)
import { curryRight } from 'es-toolkit';
const curriedMain = curryRight(subtract);
curriedMain(1)(2)(5); // 5 - 2 - 1 = 2
curriedMain(1, 2)(5); // 2 is ignored, so it returns a function instead of a result
```

Pass `curryRight.placeholder` to leave a position empty and set the other arguments first. The empty position is filled with the argument of the next call. In the example below, the first argument (the name) and the third argument (the time) are set first, and the action in the middle is passed later.

```typescript
import { curryRight } from 'es-toolkit/compat';

function formatMessage(name, action, time) {
  return `${name} ${action} at ${time}`;
}

const curriedFormat = curryRight(formatMessage);

// Leave the middle position empty and set the name and time
const formatMorningAction = curriedFormat('John', curryRight.placeholder, '9 AM');

// Fill the empty position
console.log(formatMorningAction('logged in')); // 'John logged in at 9 AM'
```

Use `arity` to set how many arguments must be collected before the original function is called. If you omit it, `func.length` is used. A function with only a rest parameter (`...words`) has a `func.length` of `0`, so it runs on the first call, but with `arity` set to `3`, it waits until three arguments are collected.

```typescript
import { curryRight } from 'es-toolkit/compat';

function joinWords(...words) {
  return words.join(' ');
}

// Waits until three arguments are collected
const curriedJoin = curryRight(joinWords, 3);
console.log(curriedJoin('currying')('learn')('I')); // 'I learn currying'
```

If you don't need `curryRight.placeholder`, you can curry with closures yourself. The two functions below give the same result, but the closure is faster.

```typescript
import { curryRight } from 'es-toolkit/compat';

// Curry with curryRight
const curriedSubtract = curryRight((a, b, c) => a - b - c);

// Take arguments from the last one with closures yourself
const manualCurryRight = c => b => a => a - b - c;

console.log(curriedSubtract(1)(2)(5)); // 2
console.log(manualCurryRight(1)(2)(5)); // 2
```

It's useful for creating reusable functions with the trailing arguments set in advance. The example below sets the time and level of a log function in advance, creating `errorLog` and `infoLog` that only need a message.

```typescript
import { curryRight } from 'es-toolkit/compat';

function formatLog(message, level, timestamp) {
  return `[${timestamp}] ${level}: ${message}`;
}

const curriedLog = curryRight(formatLog);

// Set the time and level in advance
const todayLog = curriedLog('2025-01-01');
const errorLog = todayLog('ERROR');
const infoLog = todayLog('INFO');

console.log(errorLog('Database connection failed')); // '[2025-01-01] ERROR: Database connection failed'
console.log(infoLog('Server started')); // '[2025-01-01] INFO: Server started'
```

#### Parameters

- `func` (`Function`): The function to curry from right to left.
- `arity` (`number`, optional): The arity (number of arguments) of the function. If omitted, `func.length` is used.

#### Returns

(`Function & { placeholder: symbol }`): Returns a function curried from right to left. The `placeholder` property can be used to control argument positions.
