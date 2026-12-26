# before (Lodash 호환성)

::: warning `es-toolkit`의 [`before`](../../../reference/function/before.md)를 사용하세요

이 `before` 함수는 복잡한 타입 검증과 정수 변환 처리로 인해 느리게 동작해요.

대신 더 빠르고 현대적인 `es-toolkit`의 [before](../../../reference/function/before.md)를 사용하세요.

:::

함수를 지정된 횟수까지만 실행하고, 그 이후엔 마지막 결과를 반환하는 함수를 만들어요.

```typescript
const limitedFunction = before(n, func);
```

## 사용법

### `before(n, func)`

함수가 특정 횟수까지만 실행되도록 제한하고 싶을 때 `before`를 사용하세요. 함수 호출 횟수를 제한하거나, 초기 설정 단계에서만 함수를 실행하고 싶을 때 유용해요.

`before`에 횟수 `n`과 함수를 넘기면, 원래 함수를 `n - 1`번까지만 실행하는 새 함수를 만들어요. 아래 예시에서는 `n`이 3이라서 처음 두 번만 `count`를 늘리고, 세 번째 호출부터는 마지막 결과인 `2`를 그대로 반환해요.

```typescript
import { before } from 'es-toolkit/compat';

let count = 0;
const beforeThree = before(3, () => ++count);

// 처음 두 번은 원래 함수를 실행해요
console.log(beforeThree()); // 1
console.log(beforeThree()); // 2

// 세 번째 호출부터는 마지막 결과를 반환해요
console.log(beforeThree()); // 2
console.log(beforeThree()); // 2
```

새 함수에 넘긴 인수는 원래 함수에 그대로 전달돼요. 실행 횟수를 다 쓴 뒤에는 다른 인수로 호출해도 원래 함수를 실행하지 않아요. 아래 예시에서 세 번째 호출은 `'multiply'`를 넘겼지만 계산하지 않고, 두 번째 호출의 결과인 `6`을 반환해요.

```typescript
import { before } from 'es-toolkit/compat';

const limitedCalculator = before(3, (operation, a, b) => {
  return operation === 'add' ? a + b : a - b;
});

// 인수를 원래 함수에 그대로 전달해요
console.log(limitedCalculator('add', 5, 3)); // 8
console.log(limitedCalculator('subtract', 10, 4)); // 6

// 실행 횟수를 다 써서 마지막 결과를 반환해요
console.log(limitedCalculator('multiply', 7, 2)); // 6
```

`n`이 0이나 1이면 원래 함수는 한 번도 실행되지 않아요. 이때 새 함수는 항상 `undefined`를 반환해요.

```typescript
import { before } from 'es-toolkit/compat';

const neverCalled = before(0, () => '결과');
const alsoNeverCalled = before(1, () => '결과');

// 원래 함수가 실행되지 않아서 undefined를 반환해요
console.log(neverCalled()); // undefined
console.log(alsoNeverCalled()); // undefined
```

`before` 없이 클로저로 직접 만들 수도 있어요. 호출 횟수와 마지막 결과를 변수에 저장해 두고, 횟수가 `limit - 1`보다 작을 때만 원래 함수를 실행하면 돼요.

```typescript
import { before } from 'es-toolkit/compat';

// before를 사용해요
const beforeThree = before(3, myFunction);

// 클로저로 직접 만들어요
function createBefore(limit, callback) {
  let callCount = 0;
  let lastResult;

  return function (...args) {
    if (callCount < limit - 1) {
      lastResult = callback.apply(this, args);
      callCount++;
    }
    return lastResult;
  };
}

const beforeThreeAlternative = createBefore(3, myFunction);
```

초기화처럼 처음 한 번만 실행해야 하는 작업에 유용해요. `n`을 2로 넘기면 원래 함수는 첫 호출에서만 실행되고, 이후 호출은 첫 결과를 그대로 반환해요.

```typescript
import { before } from 'es-toolkit/compat';

const initialize = before(2, () => {
  console.log('데이터베이스 초기화 중...');
  return '초기화 완료';
});

function query(sql) {
  initialize();
  return `쿼리 실행: ${sql}`;
}

// 첫 쿼리에서만 초기화를 실행해요
query('SELECT * FROM users'); // '데이터베이스 초기화 중...'을 출력해요
query('SELECT * FROM products'); // 초기화를 다시 실행하지 않아요
```

#### 파라미터

- `n` (`number`): 함수를 실행할 최대 횟수예요. n-1번째까지 실행되고, n번째부터는 마지막 결과를 반환해요.
- `func` (`Function`): 제한할 함수예요.

#### 반환 값

(`Function`): 지정된 횟수까지만 원본 함수를 실행하고, 그 이후엔 마지막 결과를 반환하는 새로운 함수를 반환해요.
