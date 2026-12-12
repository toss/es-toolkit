# bind (Lodash Compatibility)

::: warning Use `Function.prototype.bind()`

This `bind` function operates slowly due to complex placeholder handling, constructor function checking, and argument merging logic. If you don't need placeholders, the native `Function.prototype.bind()` is faster and simpler.

Use the faster and standard `Function.prototype.bind()` instead.

:::

Creates a function that fixes the `this` context and provides some arguments in advance.

```typescript
const boundFunction = bind(func, thisObj, ...partialArgs);
```

## Usage

### `bind(func, thisObj, ...partialArgs)`

Use `bind` when you want to fix the `this` context of a function or provide some arguments in advance. It's especially useful when you want to use placeholders to provide arguments at specific positions later.

Pass `bind` a function, an object to use as `this`, and arguments to provide in advance, and it returns a new function. When you call the returned function, the arguments you pass are added after the ones provided in advance, and the original function is called. In the example below, `this` is fixed to `object` and the first argument is fixed to `'Hello'`.

```typescript
import { bind } from 'es-toolkit/compat';

function greet(greeting, punctuation) {
  return greeting + ' ' + this.user + punctuation;
}

const object = { user: 'John' };
const boundGreet = bind(greet, object, 'Hello');

// Pass only the last argument
console.log(boundGreet('!')); // 'Hello John!'
console.log(boundGreet('~')); // 'Hello John~'
```

If you don't use `bind.placeholder`, the result is the same as the native `Function.prototype.bind()`. The native `bind` is faster, so use it in that case.

```typescript
import { bind } from 'es-toolkit/compat';

// Use bind from compat
const boundGreet1 = bind(greet, object, 'Hello');

// Use the native bind (faster)
const boundGreet2 = greet.bind(object, 'Hello');

console.log(boundGreet1('!')); // 'Hello John!'
console.log(boundGreet2('!')); // 'Hello John!'
```

Pass `bind.placeholder` to leave a position empty and set the arguments after it first. The empty positions are filled from the front with the arguments you pass when you call the returned function. In the example below, only the last argument, `' points'`, is set in advance, and the first three arguments are passed at call time.

```typescript
import { bind } from 'es-toolkit/compat';

function calculate(operation, a, b, suffix) {
  return `${a} ${operation} ${b} = ${operation === '+' ? a + b : a - b}${suffix}`;
}

// Leave the first three positions empty and set only the last argument
const calcWithSuffix = bind(calculate, null, bind.placeholder, bind.placeholder, bind.placeholder, ' points');

console.log(calcWithSuffix('+', 5, 3)); // '5 + 3 = 8 points'
console.log(calcWithSuffix('-', 10, 4)); // '10 - 4 = 6 points'
```

If you call the returned function with `new`, the value passed as `this` is ignored and the original function is called as a constructor. In the example below, it creates a constructor with `city` set to `'Seoul'`, then calls it with `new` to create a `Person` instance.

```typescript
import { bind } from 'es-toolkit/compat';

function Person(name, age, city) {
  this.name = name;
  this.age = age;
  this.city = city;
}

const SeoulPerson = bind(Person, null, bind.placeholder, bind.placeholder, 'Seoul');

// Calling it with new creates a Person instance
const person = new SeoulPerson('John', 30);
console.log(person); // Person { name: 'John', age: 30, city: 'Seoul' }
```

It's useful for fixing some arguments of a function you pass as a callback. The example below fixes the second argument of `parseInt`, the radix, to `10`. That way, the index that `map` passes isn't used as the radix, and every string is converted as a decimal number.

```typescript
import { bind } from 'es-toolkit/compat';

// Leave the first position empty and fix the radix to 10
const parseDecimal = bind(parseInt, null, bind.placeholder, 10);

console.log(['1', '2', '3'].map(parseDecimal)); // [1, 2, 3]

// If you pass parseInt as is, the index is used as the radix
console.log(['1', '2', '3'].map(parseInt)); // [1, NaN, NaN]
```

#### Parameters

- `func` (`Function`): The function to bind.
- `thisObj` (`any`, optional): The `this` value to bind to the function.
- `...partialArgs` (`Array<any>`): The arguments to provide in advance. You can use `bind.placeholder` to specify positions to be provided later.

#### Returns

(`Function`): Returns a new function with `this` fixed and some arguments applied in advance.
