# isString

Checks if a given value is a string.

```typescript
const result = isString(value);
```

## Usage

### `isString(value)`

Use `isString` when you want to check if a value is a string. It's useful for distinguishing string types from other primitive types or objects.

```typescript
import { isString } from 'es-toolkit/predicate';

// String values
console.log(isString('hello')); // true
console.log(isString('')); // true
console.log(isString('123')); // true
console.log(isString('true')); // true

// Non-string values
console.log(isString(123)); // false
console.log(isString(true)); // false
console.log(isString(null)); // false
console.log(isString(undefined)); // false
console.log(isString([])); // false
console.log(isString({})); // false
console.log(isString(new String('hello'))); // false (String object)
```

`isString` is a type guard, so in the branch where it returns `true`, the value is narrowed to `string` and you can call string methods such as `trim` directly. The example below trims and lowercases a string, and converts any other value with `String`.

```typescript
import { isString } from 'es-toolkit/predicate';

function normalizeText(input: unknown): string {
  if (isString(input)) {
    // input is narrowed to string
    return input.trim().toLowerCase();
  }

  return String(input);
}

// Trims and lowercases only strings
console.log(normalizeText('  HELLO  ')); // 'hello'
console.log(normalizeText(123)); // '123'
console.log(normalizeText(null)); // 'null'
```

#### Parameters

- `value` (`unknown`): The value to check if it's a string.

#### Returns

(`value is string`): Returns `true` if the value is a string, `false` otherwise.
