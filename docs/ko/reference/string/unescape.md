# unescape

HTML 엔티티 문자를 원래 문자로 변환해요.

```typescript
const result = unescape(str);
```

## 사용법

### `unescape(str)`

HTML에서 사용되는 엔티티 문자들을 원래 문자로 바꾸고 싶을 때 `unescape`를 사용하세요. `&amp;`, `&lt;`, `&gt;`, `&quot;`, `&#39;` 같은 HTML 엔티티를 `&`, `<`, `>`, `"`, `'` 문자로 변환해요. [`escape`](./escape.md) 함수의 반대 동작을 해요.

```typescript
import { unescape } from 'es-toolkit/string';

// HTML 태그 엔티티를 원래 문자로 변환해요
unescape('This is a &lt;div&gt; element.');
// 반환 값: 'This is a <div> element.'

// 따옴표 엔티티를 원래 문자로 변환해요
unescape('This is a &quot;quote&quot;');
// 반환 값: 'This is a "quote"'

// 작은따옴표 엔티티를 원래 문자로 변환해요
unescape('This is a &#39;quote&#39;');
// 반환 값: 'This is a 'quote''

// 앰퍼샌드 엔티티를 원래 문자로 변환해요
unescape('This is a &amp; symbol');
// 반환 값: 'This is a & symbol'
```

여러 엔티티가 섞인 문자열도 한 번에 변환해요. 다만 위의 다섯 가지 엔티티만 변환하고, `&copy;` 같은 다른 엔티티는 그대로 남겨요.

```typescript
import { unescape } from 'es-toolkit/string';

// 여러 엔티티를 한 번에 변환해요
unescape('&quot;Hello &amp; Welcome&quot; &lt;says the &gt; user');
// 반환 값: '"Hello & Welcome" <says the > user'

// 다섯 가지 외의 엔티티는 그대로 둬요
unescape('&copy; es-toolkit');
// 반환 값: '&copy; es-toolkit'
```

#### 파라미터

- `str` (`string`): 변환할 문자열이에요.

#### 반환 값

(`string`): HTML 엔티티가 원래 문자로 변환된 문자열을 반환해요.
