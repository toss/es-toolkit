# isFunction

주어진 값이 함수인지 확인해요.

```typescript
const result = isFunction(value);
```

## 사용법

### `isFunction(value)`

값이 함수인지 확인하고 싶을 때 `isFunction`을 사용하세요. 일반 함수, 비동기 함수, 제너레이터 함수, 생성자 함수 등 모든 종류의 함수를 감지할 수 있어요.

```typescript
import { isFunction } from 'es-toolkit/predicate';

// 일반 함수들
console.log(isFunction(function () {})); // true
console.log(isFunction(() => {})); // true
console.log(isFunction(Array.prototype.slice)); // true

// 비동기 함수
console.log(isFunction(async function () {})); // true
console.log(isFunction(async () => {})); // true

// 제너레이터 함수
console.log(isFunction(function* () {})); // true

// 생성자 함수들
console.log(isFunction(Array)); // true
console.log(isFunction(Date)); // true
console.log(isFunction(RegExp)); // true
console.log(isFunction(Promise)); // true
```

함수가 아닌 값에는 `false`를 반환해요. `call` 메서드를 가진 객체처럼 함수와 비슷해 보이는 값도, `typeof`로 확인했을 때 `'function'`이 아니면 함수로 보지 않아요.

```typescript
import { isFunction } from 'es-toolkit/predicate';

// 함수가 아닌 값은 false를 반환해요
console.log(isFunction({})); // false
console.log(isFunction([])); // false
console.log(isFunction('text')); // false
console.log(isFunction(42)); // false
console.log(isFunction(null)); // false
console.log(isFunction(undefined)); // false

// 함수처럼 보이는 객체도 false를 반환해요
console.log(isFunction({ call: function () {} })); // false
```

`isFunction`은 타입 가드라서 `true`를 반환한 분기 안에서는 값을 함수로 호출할 수 있어요. 아래 예시는 선택적으로 받은 콜백이 함수일 때만 계산 결과를 넘겨서 호출해요.

```typescript
import { isFunction } from 'es-toolkit/predicate';

function doubleAll(numbers: number[], onDone?: unknown) {
  const result = numbers.map(n => n * 2);

  if (isFunction(onDone)) {
    // onDone이 함수 타입으로 좁혀져서 바로 호출할 수 있어요
    onDone(result);
  }

  return result;
}

// 콜백이 함수일 때만 호출해요
doubleAll([1, 2, 3], result => console.log(result)); // [2, 4, 6]을 출력해요
doubleAll([1, 2, 3], 'not a function'); // 콜백을 호출하지 않아요
```

#### 파라미터

- `value` (`unknown`): 함수인지 확인할 값이에요.

#### 반환 값

(`value is (...args: any[]) => any`): 값이 함수이면 `true`, 그렇지 않으면 `false`를 반환해요.
