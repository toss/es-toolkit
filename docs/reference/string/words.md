# words

Splits a string into an array of words.

```typescript
const result = words(str);
```

## Usage

### `words(str)`

Use `words` when you want to split a string into individual words. It splits words based on camelCase, kebab-case, spaces, punctuation, and correctly recognizes emojis and Unicode characters. It's useful when processing strings with various naming conventions.

```typescript
import { words } from 'es-toolkit/string';

// Split strings separated by punctuation and spaces into words
words('fred, barney, & pebbles');
// Returns: ['fred', 'barney', 'pebbles']

// Correctly split camelCase and consecutive uppercase letters
words('camelCaseHTTPRequest🚀');
// Returns: ['camel', 'Case', 'HTTP', 'Request', '🚀']

// Handle Unicode characters and numbers
words('Lunedì 18 Set');
// Returns: ['Lunedì', '18', 'Set']
```

Separators such as `_`, `-`, and `.` are treated as word boundaries and left out of the result. The boundary between letters and digits also counts as a word boundary, so as the example below shows, you can split snake_case and kebab-case names as well as strings that contain version numbers.

```typescript
import { words } from 'es-toolkit/string';

// Split snake_case and kebab-case into words
words('user_profile_data');
// Returns: ['user', 'profile', 'data']

words('user-profile-data');
// Returns: ['user', 'profile', 'data']

// Also split between letters and digits, and around dots
words('XMLHttpRequest2.0_parser-v1.2');
// Returns: ['XML', 'Http', 'Request', '2', '0', 'parser', 'v', '1', '2']
```

#### Parameters

- `str` (`string`): The string to split into words.

#### Returns

(`string[]`): Returns an array of words split from the string.
