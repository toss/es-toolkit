# upperCase

Converts a string to a format where all letters are uppercase and words are separated by spaces.

```typescript
const result = upperCase(str);
```

## Usage

### `upperCase(str)`

Use `upperCase` when you want to convert a string to uppercase notation. It converts each word to uppercase and connects words with spaces. It can handle strings in various notations like camelCase, kebab-case, snake_case, etc.

```typescript
import { upperCase } from 'es-toolkit/string';

// Convert camelCase to uppercase notation
upperCase('camelCase');
// Returns: 'CAMEL CASE'

// Convert strings that already have spaces
upperCase('some whitespace');
// Returns: 'SOME WHITESPACE'

// Convert kebab-case to uppercase notation
upperCase('hyphen-text');
// Returns: 'HYPHEN TEXT'

// Handle strings with consecutive uppercase letters
upperCase('HTTPSRequest');
// Returns: 'HTTPS REQUEST'
```

It's useful when you want to bring a list of names written in mixed notations into the same format. The example below applies `upperCase` to keys written in snake_case, camelCase, and kebab-case, turning them all into space-separated uppercase.

```typescript
import { upperCase } from 'es-toolkit/string';

// Convert keys in different notations to the same format
const apiKeys = ['user_name', 'firstName', 'email-address', 'phoneNumber'];
const upperCaseKeys = apiKeys.map(key => upperCase(key));
console.log(upperCaseKeys);
// ['USER NAME', 'FIRST NAME', 'EMAIL ADDRESS', 'PHONE NUMBER']
```

#### Parameters

- `str` (`string`): The string to convert to uppercase notation.

#### Returns

(`string`): Returns a string with each word converted to uppercase and separated by spaces.
