# isString

주어진 값이 문자열인지 확인해요.

```typescript
const result = isString(value);
```

## 사용법

### `isString(value)`

값이 문자열인지 확인하고 싶을 때 `isString`을 사용하세요. 문자열 타입을 다른 원시 타입이나 객체와 구분할 때 유용해요.

```typescript
import { isString } from 'es-toolkit/predicate';

// 문자열 값들
console.log(isString('hello')); // true
console.log(isString('')); // true
console.log(isString('123')); // true
console.log(isString('true')); // true

// 문자열이 아닌 값들
console.log(isString(123)); // false
console.log(isString(true)); // false
console.log(isString(null)); // false
console.log(isString(undefined)); // false
console.log(isString([])); // false
console.log(isString({})); // false
console.log(isString(new String('hello'))); // false (String 객체)
```

`isString`은 타입 가드라서 `true`를 반환한 분기에서는 값이 `string`으로 좁혀지고, `trim` 같은 문자열 메서드를 바로 호출할 수 있어요. 아래 예시는 문자열이면 앞뒤 공백을 지우고 소문자로 바꾸고, 문자열이 아니면 `String`으로 변환해요.

```typescript
import { isString } from 'es-toolkit/predicate';

function normalizeText(input: unknown): string {
  if (isString(input)) {
    // input이 string 타입으로 좁혀져요
    return input.trim().toLowerCase();
  }

  return String(input);
}

// 문자열만 공백을 지우고 소문자로 바꿔요
console.log(normalizeText('  HELLO  ')); // 'hello'
console.log(normalizeText(123)); // '123'
console.log(normalizeText(null)); // 'null'
```

#### 파라미터

- `value` (`unknown`): 문자열인지 확인할 값이에요.

#### 반환 값

(`value is string`): 값이 문자열이면 `true`, 그렇지 않으면 `false`를 반환해요.
