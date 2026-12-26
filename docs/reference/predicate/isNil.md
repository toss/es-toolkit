# isNil

Checks if a value is `null` or `undefined`.

```typescript
const result = isNil(value);
```

## Usage

### `isNil(value)`

Use `isNil` when you want to check if a value is `null` or `undefined`.

```typescript
import { isNil } from 'es-toolkit/predicate';

// null or undefined values
console.log(isNil(null)); // true
console.log(isNil(undefined)); // true

// Other values
console.log(isNil(0)); // false
console.log(isNil('')); // false
console.log(isNil(false)); // false
console.log(isNil([])); // false
console.log(isNil({})); // false
```

`isNil` is a type guard, so TypeScript narrows the value's type in each branch. In the example below, `value` has the type `string | null | undefined`. It's narrowed to `null | undefined` in the branch where `isNil` returns `true`, and to `string` in the `else` branch. That's why you can call `toUpperCase` directly in the `else` branch.

```typescript
import { isNil } from 'es-toolkit/predicate';

function processValue(value: string | null | undefined) {
  if (isNil(value)) {
    // value is now narrowed to null | undefined
    console.log('Value is empty');
  } else {
    // value is narrowed to string
    console.log(value.toUpperCase());
  }
}
```

#### Parameters

- `value` (`unknown`): The value to check if it's `null` or `undefined`.

#### Returns

(`value is null | undefined`): Returns `true` if the value is `null` or `undefined`, `false` otherwise.
