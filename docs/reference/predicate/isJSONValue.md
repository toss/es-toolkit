# isJSONValue

Checks if a value is a valid JSON value.

```typescript
const result = isJSONValue(value);
```

## Usage

### `isJSONValue(value)`

Use `isJSONValue` when you want to check if a value can be JSON-serialized. According to JSON specifications, valid values are `null`, objects, arrays, strings, numbers, and booleans. This function is the foundation for other JSON-related type guards.

```typescript
import { isJSONValue } from 'es-toolkit/predicate';

// Primitive JSON values
console.log(isJSONValue(null)); // true
console.log(isJSONValue('hello')); // true
console.log(isJSONValue(42)); // true
console.log(isJSONValue(true)); // true
console.log(isJSONValue(false)); // true

// Objects and arrays (all internal values must also be valid)
console.log(isJSONValue({ name: 'John', age: 30 })); // true
console.log(isJSONValue([1, 2, 3, 'text'])); // true
console.log(isJSONValue([])); // true (empty array)
console.log(isJSONValue({})); // true (empty object)

// Nested structures
const complexData = {
  user: {
    name: 'Alice',
    active: true,
    scores: [95, 87, 92],
  },
  metadata: null,
};
console.log(isJSONValue(complexData)); // true
```

It returns `false` for values that can't be serialized to JSON. Functions, `undefined`, `Symbol`, `BigInt`, and class instances such as `Date` or `RegExp` are types the JSON specification doesn't have. If an object or array contains even one such value, that object or array is `false` too.

```typescript
import { isJSONValue } from 'es-toolkit/predicate';

// undefined is not supported in JSON
console.log(isJSONValue(undefined)); // false

// Functions cannot be JSON-serialized
console.log(isJSONValue(() => {})); // false
console.log(isJSONValue(function () {})); // false

// Symbol is not supported in JSON
console.log(isJSONValue(Symbol('test'))); // false

// Date objects must be converted to strings in JSON
console.log(isJSONValue(new Date())); // false

// RegExp objects are not supported in JSON
console.log(isJSONValue(/pattern/)); // false

// Objects/arrays containing functions or undefined
console.log(isJSONValue({ name: 'John', greet: () => {} })); // false
console.log(isJSONValue([1, 2, undefined])); // false

// BigInt is not supported in JSON
console.log(isJSONValue(BigInt(123))); // false
```

`isJSONValue` is a type guard, so when it returns `true`, the value is narrowed to a JSON value type. In the example below, only values that pass the check are serialized with `JSON.stringify`, and values that can't be serialized, such as an object containing a function, return `null`.

```typescript
import { isJSONValue } from 'es-toolkit/predicate';

function safeJsonStringify(data: unknown): string | null {
  if (isJSONValue(data)) {
    // data is narrowed to a JSON value type
    return JSON.stringify(data);
  }

  return null;
}

// Serializes only JSON values
console.log(safeJsonStringify({ name: 'test', values: [1, 2, 3] })); // '{"name":"test","values":[1,2,3]}'
console.log(safeJsonStringify({ name: 'test', callback: () => {} })); // null
```

Use it together with [`isJSONObject`](./isJSONObject.md) or [`isJSONArray`](./isJSONArray.md) to handle each kind of JSON value differently. The example below first checks that the value is a JSON value with `isJSONValue`, then logs the keys of an object, the length of an array, or the value itself for any other primitive value.

```typescript
import { isJSONArray, isJSONObject, isJSONValue } from 'es-toolkit/predicate';

function describeJsonData(data: unknown) {
  if (!isJSONValue(data)) {
    throw new Error('Invalid JSON value');
  }

  // Handle each kind of JSON value differently
  if (isJSONObject(data)) {
    console.log('This is a JSON object:', Object.keys(data));
  } else if (isJSONArray(data)) {
    console.log('This is a JSON array:', data.length, 'items');
  } else {
    console.log('This is a primitive JSON value:', data);
  }
}
```

Only finite numbers return `true`. `Infinity`, `-Infinity`, and `NaN` return `false` because `JSON.stringify` turns them into `null`, so the original value can't be stored as is. Empty strings, `0`, and `false` are valid JSON values, so they return `true`.

```typescript
import { isJSONValue } from 'es-toolkit/predicate';

// Non-finite numbers return false
console.log(isJSONValue(Infinity)); // false
console.log(isJSONValue(-Infinity)); // false
console.log(isJSONValue(NaN)); // false

// Empty or falsy values are JSON values too
console.log(isJSONValue('')); // true
console.log(isJSONValue(0)); // true
console.log(isJSONValue(false)); // true
```

Objects return `true` only when they are plain objects whose prototype is `Object.prototype` or `null`. An object created with `Object.create` using another object as its prototype returns `false`.

```typescript
import { isJSONValue } from 'es-toolkit/predicate';

// An object with a null prototype returns true
const bareObject = Object.create(null);
bareObject.own = 'property';
console.log(isJSONValue(bareObject)); // true

// An object whose prototype is another object returns false
const derivedObject = Object.create({ inherited: 'value' });
derivedObject.own = 'property';
console.log(isJSONValue(derivedObject)); // false
```

#### Parameters

- `value` (`unknown`): The value to check if it's a valid JSON value.

#### Returns

(`value is Record<string, any> | any[] | string | number | boolean | null`): Returns `true` if the value is a valid JSON value, `false` otherwise.
