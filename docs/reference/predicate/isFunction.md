# isFunction

Checks if a value is a function.

```typescript
const result = isFunction(value);
```

## Usage

### `isFunction(value)`

Use `isFunction` when you want to check if a value is a function. Can detect all types of functions including regular functions, async functions, generator functions, and constructor functions.

```typescript
import { isFunction } from 'es-toolkit/predicate';

// Regular functions
console.log(isFunction(function () {})); // true
console.log(isFunction(() => {})); // true
console.log(isFunction(Array.prototype.slice)); // true

// Async functions
console.log(isFunction(async function () {})); // true
console.log(isFunction(async () => {})); // true

// Generator functions
console.log(isFunction(function* () {})); // true

// Constructors
console.log(isFunction(Array)); // true
console.log(isFunction(Date)); // true
console.log(isFunction(RegExp)); // true
console.log(isFunction(Promise)); // true
```

It returns `false` for values that aren't functions. Even a value that looks like a function, such as an object with a `call` method, isn't treated as a function unless `typeof` reports it as `'function'`.

```typescript
import { isFunction } from 'es-toolkit/predicate';

// Returns false for values that aren't functions
console.log(isFunction({})); // false
console.log(isFunction([])); // false
console.log(isFunction('text')); // false
console.log(isFunction(42)); // false
console.log(isFunction(null)); // false
console.log(isFunction(undefined)); // false

// Returns false even for objects that look like functions
console.log(isFunction({ call: function () {} })); // false
```

`isFunction` is a type guard, so inside the branch where it returns `true`, you can call the value as a function. In the example below, an optional callback is called with the computed result only when it is a function.

```typescript
import { isFunction } from 'es-toolkit/predicate';

function doubleAll(numbers: number[], onDone?: unknown) {
  const result = numbers.map(n => n * 2);

  if (isFunction(onDone)) {
    // onDone is narrowed to a function type, so you can call it directly
    onDone(result);
  }

  return result;
}

// Calls the callback only when it is a function
doubleAll([1, 2, 3], result => console.log(result)); // Logs [2, 4, 6]
doubleAll([1, 2, 3], 'not a function'); // Does not call the callback
```

#### Parameters

- `value` (`unknown`): The value to check if it's a function.

#### Returns

(`value is (...args: any[]) => any`): Returns `true` if the value is a function, `false` otherwise.
