# isJSON

Checks if a value is a valid JSON string.

```typescript
const result = isJSON(value);
```

## Usage

### `isJSON(value)`

Use `isJSON` when you want to check if a string is a valid JSON format. This function verifies if it can be parsed with `JSON.parse()`. According to JSON specifications, strings representing objects, arrays, strings, numbers, booleans, and `null` are all valid.

```typescript
import { isJSON } from 'es-toolkit/predicate';

// Valid JSON strings
console.log(isJSON('{"name":"John","age":30}')); // true
console.log(isJSON('[1,2,3]')); // true
console.log(isJSON('"hello world"')); // true
console.log(isJSON('42')); // true
console.log(isJSON('true')); // true
console.log(isJSON('false')); // true
console.log(isJSON('null')); // true
console.log(isJSON('{}')); // true (empty object is valid)
console.log(isJSON('[]')); // true (empty array is valid)

// Invalid JSON strings
console.log(isJSON('undefined')); // false
console.log(isJSON('function() {}')); // false
console.log(isJSON('{name: "John"}')); // false (keys without quotes)
console.log(isJSON("{'name': 'John'}")); // false (single quotes)
```

It always returns `false` for values that aren't strings. Even if a value, such as an object or an array, could be converted to JSON, only values that are already JSON strings return `true`.

```typescript
import { isJSON } from 'es-toolkit/predicate';

// Returns false for anything that isn't a string
console.log(isJSON({ name: 'John' })); // false
console.log(isJSON([1, 2, 3])); // false
console.log(isJSON(42)); // false
console.log(isJSON(true)); // false
console.log(isJSON(null)); // false
console.log(isJSON(undefined)); // false
```

`isJSON` is a type guard, so when it returns `true`, the value is narrowed to `string`. As the example below shows, a value that passes the check can go straight into `JSON.parse`, and you don't need to handle parse errors separately.

```typescript
import { isJSON } from 'es-toolkit/predicate';

function parseConfig(input: unknown) {
  if (isJSON(input)) {
    // input is narrowed to string
    return JSON.parse(input);
  }

  return null;
}

// Returns the parsed value for a JSON string, or null otherwise
console.log(parseConfig('{"theme":"dark"}')); // { theme: 'dark' }
console.log(parseConfig('{theme: dark}')); // null
```

Nested JSON that spans multiple lines also returns `true` as long as `JSON.parse` can parse it. On the other hand, it returns `false` when the string uses syntax that JavaScript objects allow but JSON doesn't, such as a comma after the last item.

```typescript
import { isJSON } from 'es-toolkit/predicate';

const complexJson = `{
  "users": [
    {
      "id": 1,
      "name": "Alice",
      "preferences": {
        "theme": "dark",
        "notifications": true
      }
    }
  ],
  "meta": {
    "total": 1,
    "page": 1
  }
}`;

// Nested JSON is checked too
console.log(isJSON(complexJson)); // true

// Returns false when there is a trailing comma
console.log(isJSON('{ "name": "John", }')); // false
```

#### Parameters

- `value` (`unknown`): The value to check if it's a valid JSON string.

#### Returns

(`value is string`): Returns `true` if the value is a valid JSON string, `false` otherwise.
