# isRegExp

주어진 값이 `RegExp` 인스턴스인지 확인해요.

```typescript
const result = isRegExp(value);
```

## 사용법

### `isRegExp(value)`

값이 `RegExp` 인스턴스인지 확인하고 싶을 때 `isRegExp`를 사용하세요. 정규식 객체를 일반 문자열이나 다른 객체와 구분할 때 유용해요.

```typescript
import { isRegExp } from 'es-toolkit/predicate';

// RegExp 인스턴스들
const regex1 = /abc/;
const regex2 = new RegExp('abc');
const regex3 = new RegExp('\\d+', 'g');

console.log(isRegExp(regex1)); // true
console.log(isRegExp(regex2)); // true
console.log(isRegExp(regex3)); // true

// RegExp가 아닌 값들
console.log(isRegExp('/abc/')); // false (문자열)
console.log(isRegExp('abc')); // false
console.log(isRegExp({})); // false
console.log(isRegExp(null)); // false
console.log(isRegExp(undefined)); // false
```

`isRegExp`는 타입 가드라서, `true`를 반환한 분기 안에서는 TypeScript가 값을 `RegExp`로 좁혀 줘요. 아래 예시는 정규식을 받으면 그대로 `test`를 호출하고, 문자열을 받으면 정규식으로 만들어서 검사해요. 둘 다 아니면 `false`를 반환해요.

```typescript
import { isRegExp } from 'es-toolkit/predicate';

function matchesPattern(pattern: unknown, text: string) {
  if (isRegExp(pattern)) {
    // pattern이 RegExp 타입으로 좁혀져요
    return pattern.test(text);
  }

  if (typeof pattern === 'string') {
    return new RegExp(pattern).test(text);
  }

  return false;
}

// 정규식과 문자열 패턴을 모두 받아서 검사해요
console.log(matchesPattern(/hello/, 'hello world')); // true
console.log(matchesPattern('\\d+', '123')); // true
console.log(matchesPattern(42, '42')); // false
```

#### 파라미터

- `value` (`unknown`): RegExp 인스턴스인지 확인할 값이에요.

#### 반환 값

(`value is RegExp`): 값이 RegExp 인스턴스이면 `true`, 그렇지 않으면 `false`를 반환해요.
