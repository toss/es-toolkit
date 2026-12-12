# words

문자열을 단어 단위로 나누어 배열로 반환해요.

```typescript
const result = words(str);
```

## 사용법

### `words(str)`

문자열을 개별 단어로 분리하고 싶을 때 `words`를 사용하세요. camelCase, kebab-case, 공백, 구두점 등을 기준으로 단어를 나누고, 이모지와 유니코드 문자도 올바르게 인식해요. 다양한 명명 규칙의 문자열을 처리할 때 유용해요.

```typescript
import { words } from 'es-toolkit/string';

// 구두점과 공백으로 구분된 문자열을 단어로 나눠요
words('fred, barney, & pebbles');
// 반환 값: ['fred', 'barney', 'pebbles']

// camelCase와 연속된 대문자를 올바르게 분리해요
words('camelCaseHTTPRequest🚀');
// 반환 값: ['camel', 'Case', 'HTTP', 'Request', '🚀']

// 유니코드 문자와 숫자도 처리해요
words('Lunedì 18 Set');
// 반환 값: ['Lunedì', '18', 'Set']
```

`_`, `-`, `.` 같은 구분 기호는 단어 경계로 보고 결과에서 빼요. 글자와 숫자 사이도 단어 경계로 봐서, 아래 예시처럼 snake_case나 kebab-case 이름은 물론 버전 번호가 섞인 문자열도 나눌 수 있어요.

```typescript
import { words } from 'es-toolkit/string';

// snake_case와 kebab-case를 단어로 나눠요
words('user_profile_data');
// 반환 값: ['user', 'profile', 'data']

words('user-profile-data');
// 반환 값: ['user', 'profile', 'data']

// 글자와 숫자 사이, 점 앞뒤에서도 나눠요
words('XMLHttpRequest2.0_parser-v1.2');
// 반환 값: ['XML', 'Http', 'Request', '2', '0', 'parser', 'v', '1', '2']
```

#### 파라미터

- `str` (`string`): 단어로 분리할 문자열이에요.

#### 반환 값

(`string[]`): 문자열을 단어 단위로 나눈 배열을 반환해요.
