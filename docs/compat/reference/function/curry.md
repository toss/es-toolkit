# curry (Lodash Compatibility)

::: warning Use `es-toolkit`'s `curry` or manual closures
This `curry` function performs slowly due to complex placeholder handling, arity validation, and argument composition logic.

If you don't need placeholders, use the faster `es-toolkit`'s [`curry`](../../../reference/function/curry.md) or simple closures instead.
:::

Curries a function so it can accept arguments one at a time or multiple at once.

```typescript
const curriedFunction = curry(func, arity);
```

## Usage

### `curry(func, arity)`

Use `curry` when you want to curry a function to make partial application easier. It's useful for providing arguments step by step or using placeholders to provide arguments at specific positions later.

You can pass arguments to the curried function one at a time or several at once. Once it has received as many arguments as the original function takes, it calls the original function. In the example below, however you split the arguments, `add` is called and returns `6` once `1`, `2`, and `3` have all been passed.

```typescript
import { curry } from 'es-toolkit/compat';

function add(a, b, c) {
  return a + b + c;
}

const curriedAdd = curry(add);

// Splitting the arguments gives the same result
console.log(curriedAdd(1)(2)(3)); // 6
console.log(curriedAdd(1, 2)(3)); // 6
console.log(curriedAdd(1)(2, 3)); // 6
console.log(curriedAdd(1, 2, 3)); // 6
```

Compared with `curry` from the main library, this function can take several arguments at once and also supports `curry.placeholder`. The main library's `curry` takes only one argument at a time, so if you call it like `curriedMain(1, 2)`, the `2` is ignored.

```typescript
// compat version (flexible but slow)
import { curry } from 'es-toolkit/compat';
const curriedCompat = curry(add);
curriedCompat(1, 2)(3); // 6
curriedCompat(1)(curry.placeholder, 3)(2); // 6

// Main library version (faster, takes one argument at a time)
import { curry } from 'es-toolkit';
const curriedMain = curry(add);
curriedMain(1)(2)(3); // 6
curriedMain(1, 2)(3); // 2 is ignored, so it returns a function instead of 6
```

Pass `curry.placeholder` to leave a position empty and fill in later arguments first. The empty positions are filled from the front with the arguments of the next call. In the example below, the third argument `'!'` is set first, and the greeting and name are passed later.

```typescript
import { curry } from 'es-toolkit/compat';

function greet(greeting, name, punctuation) {
  return `${greeting}, ${name}${punctuation}`;
}

const curriedGreet = curry(greet);

// Leave the first two positions empty and set only the last argument
const greetWithExclamation = curriedGreet(curry.placeholder, curry.placeholder, '!');
console.log(greetWithExclamation('Hello', 'John')); // 'Hello, John!'

// Set the first argument, then leave the second position empty and set the third
const sayHello = curriedGreet('Hello');
console.log(sayHello(curry.placeholder, '~')('Jane')); // 'Hello, Jane~'
```

Use `arity` to set how many arguments must be collected before the original function is called. If you omit it, `func.length` is used. A function with only a rest parameter (`...words`) has a `func.length` of `0`, so it runs on the first call, but with `arity` set to `3`, it waits until three arguments are collected.

```typescript
import { curry } from 'es-toolkit/compat';

function joinWords(...words) {
  return words.join(' ');
}

// Without arity, it runs right away
console.log(curry(joinWords)('I')); // 'I'

// Waits until three arguments are collected
const curriedJoin = curry(joinWords, 3);
console.log(curriedJoin('I')('learn')('currying')); // 'I learn currying'
```

If you call the curried function with `new`, it calls the original function as a constructor. In the example below, it creates a constructor with `city` set to `'Seoul'`, then calls it with `new` to create a `Person` instance.

```typescript
import { curry } from 'es-toolkit/compat';

function Person(name, age, city) {
  this.name = name;
  this.age = age;
  this.city = city;
}

const CurriedPerson = curry(Person);
const SeoulPerson = CurriedPerson(curry.placeholder, curry.placeholder, 'Seoul');

// Calling it with new creates a Person instance
const person = new SeoulPerson('John', 30);
console.log(person); // Person { name: 'John', age: 30, city: 'Seoul' }
```

If you don't need `curry.placeholder`, you can curry with closures yourself. The two functions below give the same result, but the closure is faster.

```typescript
import { curry } from 'es-toolkit/compat';

// Curry with curry
const curriedAdd = curry((a, b, c) => a + b + c);

// Curry with closures yourself
const manualCurry = a => b => c => a + b + c;

console.log(curriedAdd(1)(2)(3)); // 6
console.log(manualCurry(1)(2)(3)); // 6
```

It's useful for creating reusable functions by passing frequently used arguments in advance. The example below curries functions that transform arrays, creating `mapDouble` and `filterEven` with only the transformation set in advance.

```typescript
import { curry } from 'es-toolkit/compat';

const map = curry((fn, array) => array.map(fn));
const filter = curry((predicate, array) => array.filter(predicate));

// Set only the transformation in advance
const mapDouble = map(x => x * 2);
const filterEven = filter(x => x % 2 === 0);

const numbers = [1, 2, 3, 4, 5];
console.log(mapDouble(numbers)); // [2, 4, 6, 8, 10]
console.log(filterEven(numbers)); // [2, 4]
```

#### Parameters

- `func` (`Function`): The function to curry.
- `arity` (`number`, optional): The arity (number of arguments) of the function. If omitted, `func.length` is used.

#### Returns

(`Function & { placeholder: symbol }`): Returns the curried function. The `placeholder` property allows you to control argument positions.
