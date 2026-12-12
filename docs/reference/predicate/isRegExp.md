# isRegExp

Checks if a given value is a `RegExp` instance.

```typescript
const result = isRegExp(value);
```

## Usage

### `isRegExp(value)`

Use `isRegExp` when you want to check if a value is a `RegExp` instance. It's useful for distinguishing regular expression objects from regular strings or other objects.

```typescript
import { isRegExp } from 'es-toolkit/predicate';

// RegExp instances
const regex1 = /abc/;
const regex2 = new RegExp('abc');
const regex3 = new RegExp('\\d+', 'g');

console.log(isRegExp(regex1)); // true
console.log(isRegExp(regex2)); // true
console.log(isRegExp(regex3)); // true

// Non-RegExp values
console.log(isRegExp('/abc/')); // false (string)
console.log(isRegExp('abc')); // false
console.log(isRegExp({})); // false
console.log(isRegExp(null)); // false
console.log(isRegExp(undefined)); // false
```

`isRegExp` is a type guard, so inside the branch where it returns `true`, TypeScript narrows the value to `RegExp`. In the example below, a regular expression is used as is to call `test`, while a string is first turned into a regular expression and then tested. Anything else returns `false`.

```typescript
import { isRegExp } from 'es-toolkit/predicate';

function matchesPattern(pattern: unknown, text: string) {
  if (isRegExp(pattern)) {
    // pattern is narrowed to RegExp
    return pattern.test(text);
  }

  if (typeof pattern === 'string') {
    return new RegExp(pattern).test(text);
  }

  return false;
}

// Accepts both regular expressions and string patterns
console.log(matchesPattern(/hello/, 'hello world')); // true
console.log(matchesPattern('\\d+', '123')); // true
console.log(matchesPattern(42, '42')); // false
```

#### Parameters

- `value` (`unknown`): The value to check if it's a RegExp instance.

#### Returns

(`value is RegExp`): Returns `true` if the value is a RegExp instance, `false` otherwise.
