# upperFirst

문자열의 첫 번째 글자를 대문자로 변환해요.

```typescript
const result = upperFirst(str);
```

## 사용법

### `upperFirst(str)`

문자열의 첫 글자만 대문자로 바꾸고 싶을 때 `upperFirst`를 사용하세요. 나머지 글자들은 그대로 유지해요. 문장의 시작을 대문자로 만들거나 이름을 정리할 때 유용해요.

```typescript
import { upperFirst } from 'es-toolkit/string';

// 소문자로 시작하는 문자열의 첫 글자를 대문자로 만들어요
upperFirst('fred');
// 반환 값: 'Fred'

// 이미 첫 글자가 대문자인 경우 그대로 유지해요
upperFirst('Fred');
// 반환 값: 'Fred'

// 모든 글자가 대문자인 경우에도 그대로 유지해요
upperFirst('FRED');
// 반환 값: 'FRED'
```

`upperFirst`는 문자열 전체에서 첫 글자 하나만 바꿔요. 그래서 아래 예시처럼 여러 단어로 된 문장에서도 두 번째 단어부터는 그대로 소문자로 남아요. camelCase 이름에 쓰면 나머지 대문자는 그대로 두고 첫 글자만 바꿔서 PascalCase가 돼요.

```typescript
import { upperFirst } from 'es-toolkit/string';

// 문장의 첫 글자만 대문자로 바꿔요
upperFirst('hello world');
// 반환 값: 'Hello world'

// camelCase를 PascalCase로 바꿔요
upperFirst('firstName');
// 반환 값: 'FirstName'
```

#### 파라미터

- `str` (`string`): 첫 글자를 대문자로 바꿀 문자열이에요.

#### 반환 값

(`string`): 첫 번째 글자가 대문자로 변환된 문자열을 반환해요.
