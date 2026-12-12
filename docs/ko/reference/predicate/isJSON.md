# isJSON

주어진 값이 유효한 JSON 문자열인지 확인해요.

```typescript
const result = isJSON(value);
```

## 사용법

### `isJSON(value)`

문자열이 유효한 JSON 형식인지 확인하고 싶을 때 `isJSON`을 사용하세요. 이 함수는 `JSON.parse()`로 파싱할 수 있는 문자열인지 검사해요. JSON 명세에 따라 객체, 배열, 문자열, 숫자, 참/거짓 값, `null`을 표현하는 모든 문자열이 유효해요.

```typescript
import { isJSON } from 'es-toolkit/predicate';

// 유효한 JSON 문자열들
console.log(isJSON('{"name":"John","age":30}')); // true
console.log(isJSON('[1,2,3]')); // true
console.log(isJSON('"hello world"')); // true
console.log(isJSON('42')); // true
console.log(isJSON('true')); // true
console.log(isJSON('false')); // true
console.log(isJSON('null')); // true
console.log(isJSON('{}')); // true (빈 객체는 유효)
console.log(isJSON('[]')); // true (빈 배열은 유효)

// 유효하지 않은 JSON 문자열들
console.log(isJSON('undefined')); // false
console.log(isJSON('function() {}')); // false
console.log(isJSON('{name: "John"}')); // false (키에 따옴표 없음)
console.log(isJSON("{'name': 'John'}")); // false (작은따옴표 사용)
```

문자열이 아닌 값에는 항상 `false`를 반환해요. 객체나 배열처럼 JSON으로 바꿀 수 있는 값이어도, 이미 JSON 문자열인 값만 `true`로 확인해요.

```typescript
import { isJSON } from 'es-toolkit/predicate';

// 문자열이 아니면 false를 반환해요
console.log(isJSON({ name: 'John' })); // false
console.log(isJSON([1, 2, 3])); // false
console.log(isJSON(42)); // false
console.log(isJSON(true)); // false
console.log(isJSON(null)); // false
console.log(isJSON(undefined)); // false
```

`isJSON`은 타입 가드라서 `true`를 반환하면 값이 `string`으로 좁혀져요. 아래 예시처럼 검사를 통과한 값은 바로 `JSON.parse`에 넘길 수 있고, 파싱 에러를 따로 처리하지 않아도 돼요.

```typescript
import { isJSON } from 'es-toolkit/predicate';

function parseConfig(input: unknown) {
  if (isJSON(input)) {
    // input이 string 타입으로 좁혀져요
    return JSON.parse(input);
  }

  return null;
}

// JSON 문자열이면 파싱한 값을, 아니면 null을 반환해요
console.log(parseConfig('{"theme":"dark"}')); // { theme: 'dark' }
console.log(parseConfig('{theme: dark}')); // null
```

여러 줄에 걸쳐 중첩된 JSON도 `JSON.parse`로 파싱할 수 있으면 `true`를 반환해요. 반대로 마지막 항목 뒤에 쉼표를 붙이는 것처럼 JavaScript 객체에서는 되지만 JSON에서는 허용되지 않는 문법이 있으면 `false`를 반환해요.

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

// 중첩된 JSON도 확인해요
console.log(isJSON(complexJson)); // true

// 마지막 쉼표가 있으면 false를 반환해요
console.log(isJSON('{ "name": "John", }')); // false
```

#### 파라미터

- `value` (`unknown`): 유효한 JSON 문자열인지 확인할 값이에요.

#### 반환 값

(`value is string`): 값이 유효한 JSON 문자열이면 `true`, 그렇지 않으면 `false`를 반환해요.
