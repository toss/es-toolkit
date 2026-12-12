# unescape

Converts HTML entity characters to their original characters.

```typescript
const result = unescape(str);
```

## Usage

### `unescape(str)`

Use `unescape` when you want to convert HTML entity characters back to their original characters. It converts HTML entities like `&amp;`, `&lt;`, `&gt;`, `&quot;`, `&#39;` to `&`, `<`, `>`, `"`, `'` characters. This is the inverse operation of the [`escape`](./escape.md) function.

```typescript
import { unescape } from 'es-toolkit/string';

// Convert HTML tag entities to original characters
unescape('This is a &lt;div&gt; element.');
// Returns: 'This is a <div> element.'

// Convert quote entities to original characters
unescape('This is a &quot;quote&quot;');
// Returns: 'This is a "quote"'

// Convert single quote entities to original characters
unescape('This is a &#39;quote&#39;');
// Returns: 'This is a 'quote''

// Convert ampersand entities to original characters
unescape('This is a &amp; symbol');
// Returns: 'This is a & symbol'
```

It also converts strings with several mixed entities in one pass. However, it only converts the five entities above and leaves other entities, such as `&copy;`, as they are.

```typescript
import { unescape } from 'es-toolkit/string';

// Convert multiple entities at once
unescape('&quot;Hello &amp; Welcome&quot; &lt;says the &gt; user');
// Returns: '"Hello & Welcome" <says the > user'

// Leave entities other than the five as they are
unescape('&copy; es-toolkit');
// Returns: '&copy; es-toolkit'
```

#### Parameters

- `str` (`string`): The string to convert.

#### Returns

(`string`): Returns a string with HTML entities converted to their original characters.
