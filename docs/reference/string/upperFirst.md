# upperFirst

Converts the first character of a string to uppercase.

```typescript
const result = upperFirst(str);
```

## Usage

### `upperFirst(str)`

Use `upperFirst` when you want to capitalize only the first letter of a string while keeping the rest of the letters unchanged. It's useful for capitalizing the beginning of sentences or formatting names.

```typescript
import { upperFirst } from 'es-toolkit/string';

// Capitalize the first letter of a lowercase string
upperFirst('fred');
// Returns: 'Fred'

// Keep the string as is if first letter is already uppercase
upperFirst('Fred');
// Returns: 'Fred'

// Keep the string as is even if all letters are uppercase
upperFirst('FRED');
// Returns: 'FRED'
```

`upperFirst` changes only the very first character of the whole string. So, as in the example below, even in a sentence with several words, every word after the first stays lowercase. When used on a camelCase name, it leaves the other uppercase letters alone and changes only the first character, turning it into PascalCase.

```typescript
import { upperFirst } from 'es-toolkit/string';

// Capitalize only the first letter of a sentence
upperFirst('hello world');
// Returns: 'Hello world'

// Convert camelCase to PascalCase
upperFirst('firstName');
// Returns: 'FirstName'
```

#### Parameters

- `str` (`string`): The string to capitalize the first letter of.

#### Returns

(`string`): Returns a string with the first letter converted to uppercase.
