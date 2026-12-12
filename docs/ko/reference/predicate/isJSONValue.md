# isJSONValue

주어진 값이 유효한 JSON 값인지 확인해요.

```typescript
const result = isJSONValue(value);
```

## 사용법

### `isJSONValue(value)`

값이 JSON으로 직렬화할 수 있는 유효한 값인지 확인하고 싶을 때 `isJSONValue`를 사용하세요. JSON 명세에 따라 유효한 값은 `null`, 객체, 배열, 문자열, 숫자, 참/거짓 값이에요. 이 함수는 다른 JSON 관련 타입 가드들의 기반이 되는 함수예요.

```typescript
import { isJSONValue } from 'es-toolkit/predicate';

// 원시 JSON 값들
console.log(isJSONValue(null)); // true
console.log(isJSONValue('hello')); // true
console.log(isJSONValue(42)); // true
console.log(isJSONValue(true)); // true
console.log(isJSONValue(false)); // true

// 객체와 배열 (내부 값들도 모두 유효해야 함)
console.log(isJSONValue({ name: 'John', age: 30 })); // true
console.log(isJSONValue([1, 2, 3, 'text'])); // true
console.log(isJSONValue([])); // true (빈 배열)
console.log(isJSONValue({})); // true (빈 객체)

// 중첩된 구조
const complexData = {
  user: {
    name: 'Alice',
    active: true,
    scores: [95, 87, 92],
  },
  metadata: null,
};
console.log(isJSONValue(complexData)); // true
```

JSON으로 직렬화할 수 없는 값에는 `false`를 반환해요. 함수, `undefined`, `Symbol`, `BigInt`, 그리고 `Date`나 `RegExp` 같은 클래스 인스턴스는 JSON 명세에 없는 타입이에요. 객체나 배열 안에 이런 값이 하나라도 들어 있으면 그 객체나 배열도 `false`예요.

```typescript
import { isJSONValue } from 'es-toolkit/predicate';

// undefined는 JSON에서 지원되지 않음
console.log(isJSONValue(undefined)); // false

// 함수들은 JSON으로 직렬화할 수 없음
console.log(isJSONValue(() => {})); // false
console.log(isJSONValue(function () {})); // false

// Symbol은 JSON에서 지원되지 않음
console.log(isJSONValue(Symbol('test'))); // false

// Date 객체는 JSON에서 문자열로 변환되어야 함
console.log(isJSONValue(new Date())); // false

// RegExp 객체도 JSON에서 지원되지 않음
console.log(isJSONValue(/pattern/)); // false

// 함수나 undefined가 포함된 객체/배열
console.log(isJSONValue({ name: 'John', greet: () => {} })); // false
console.log(isJSONValue([1, 2, undefined])); // false

// BigInt는 JSON에서 지원되지 않음
console.log(isJSONValue(BigInt(123))); // false
```

`isJSONValue`는 타입 가드라서 `true`를 반환하면 값이 JSON 값 타입으로 좁혀져요. 아래 예시는 검사를 통과한 값만 `JSON.stringify`로 직렬화하고, 함수가 들어 있는 객체처럼 직렬화할 수 없는 값에는 `null`을 반환해요.

```typescript
import { isJSONValue } from 'es-toolkit/predicate';

function safeJsonStringify(data: unknown): string | null {
  if (isJSONValue(data)) {
    // data가 JSON 값 타입으로 좁혀져요
    return JSON.stringify(data);
  }

  return null;
}

// JSON 값일 때만 직렬화해요
console.log(safeJsonStringify({ name: 'test', values: [1, 2, 3] })); // '{"name":"test","values":[1,2,3]}'
console.log(safeJsonStringify({ name: 'test', callback: () => {} })); // null
```

[`isJSONObject`](./isJSONObject.md)나 [`isJSONArray`](./isJSONArray.md)와 함께 쓰면 JSON 값의 종류에 따라 처리를 나눌 수 있어요. 아래 예시는 먼저 `isJSONValue`로 JSON 값인지 확인한 뒤, 객체이면 키 목록을, 배열이면 길이를, 나머지 원시 값이면 값 그대로를 출력해요.

```typescript
import { isJSONArray, isJSONObject, isJSONValue } from 'es-toolkit/predicate';

function describeJsonData(data: unknown) {
  if (!isJSONValue(data)) {
    throw new Error('Invalid JSON value');
  }

  // JSON 값의 종류에 따라 처리를 나눠요
  if (isJSONObject(data)) {
    console.log('JSON 객체예요:', Object.keys(data));
  } else if (isJSONArray(data)) {
    console.log('JSON 배열이에요:', data.length, '개 항목');
  } else {
    console.log('원시 JSON 값이에요:', data);
  }
}
```

숫자는 유한한 값만 `true`를 반환해요. `Infinity`, `-Infinity`, `NaN`은 `JSON.stringify`가 `null`로 바꿔 버려서 원래 값을 그대로 저장할 수 없기 때문에 `false`예요. 빈 문자열, `0`, `false`는 유효한 JSON 값이라 `true`를 반환해요.

```typescript
import { isJSONValue } from 'es-toolkit/predicate';

// 유한하지 않은 숫자는 false를 반환해요
console.log(isJSONValue(Infinity)); // false
console.log(isJSONValue(-Infinity)); // false
console.log(isJSONValue(NaN)); // false

// 비어 있거나 거짓으로 평가되는 값도 JSON 값이에요
console.log(isJSONValue('')); // true
console.log(isJSONValue(0)); // true
console.log(isJSONValue(false)); // true
```

객체는 프로토타입이 `Object.prototype`이거나 `null`인 순수 객체일 때만 `true`를 반환해요. `Object.create`로 다른 객체를 프로토타입으로 지정해서 만든 객체는 `false`를 반환해요.

```typescript
import { isJSONValue } from 'es-toolkit/predicate';

// 프로토타입이 null인 객체는 true를 반환해요
const bareObject = Object.create(null);
bareObject.own = 'property';
console.log(isJSONValue(bareObject)); // true

// 다른 객체를 프로토타입으로 가진 객체는 false를 반환해요
const derivedObject = Object.create({ inherited: 'value' });
derivedObject.own = 'property';
console.log(isJSONValue(derivedObject)); // false
```

#### 파라미터

- `value` (`unknown`): 유효한 JSON 값인지 확인할 값이에요.

#### 반환 값

(`value is Record<string, any> | any[] | string | number | boolean | null`): 값이 유효한 JSON 값이면 `true`, 그렇지 않으면 `false`를 반환해요.
