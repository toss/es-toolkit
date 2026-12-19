# trim

Removes whitespace or specified characters from the beginning and end of a string.

```typescript
const trimmed = trim(str, chars);
```

## Usage

### `trim(str, chars?)`

Use `trim` when you want to remove unnecessary characters from the start and end of a string. If no specific characters are specified, it removes whitespace characters.

```typescript
import { trim } from 'es-toolkit/string';

// Basic whitespace removal
trim('  hello  '); // 'hello'
trim('\t\n  hello  \r\n'); // 'hello'

// Removing specific characters
trim('--hello--', '-'); // 'hello'
trim('***hello***', '*'); // 'hello'

// Removing if any of multiple characters match
trim('##hello##world##', ['#', 'd']); // 'hello##worl'
```

When you specify multiple characters as an array, all characters that match any of them are removed.

```typescript
import { trim } from 'es-toolkit/string';

// Specifying multiple characters as an array
trim('!!@@hello@@!!', ['!', '@']); // 'hello'

// Removing numbers and special characters
trim('123abc123', ['1', '2', '3']); // 'abc'

// Removing characters and spaces together
trim('  __hello__  ', ['_', ' ']); // 'hello'
```

#### Parameters

- `str` (`string`): The string to remove characters from the beginning and end.
- `chars` (`string | string[]`, optional): The characters to remove. Can be a single-character string or an array of characters. Defaults to whitespace characters.

#### Returns

(`string`): Returns a new string with the specified characters removed from the beginning and end.

#### Throws

Throws an error if `chars` is a string with a length other than 1.

To pass several characters as one string like Lodash does (for example, `'-_'`), use `trim` from `es-toolkit/compat` instead.
