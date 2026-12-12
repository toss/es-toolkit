# curryRight (Lodash 호환성)

::: warning `es-toolkit`의 [`curryRight`](../../../reference/function/curryRight.md)나 수동 클로저를 사용하세요

이 `curryRight` 함수는 복잡한 placeholder 처리, arity 검증, 인수 합성 로직으로 인해 느리게 동작해요.

placeholder가 필요하지 않다면 대신 더 빠른 `es-toolkit`의 [`curryRight`](../../../reference/function/curryRight.md)나 간단한 클로저를 사용하세요.

:::

함수를 오른쪽부터 커링해서 마지막 인수부터 하나씩 받거나 여러 개씩 받을 수 있는 함수를 만들어요.

```typescript
const curriedFunction = curryRight(func, arity);
```

## 사용법

### `curryRight(func, arity)`

함수를 오른쪽부터 커링해서 마지막 인수부터 부분 적용하고 싶을 때 `curryRight`를 사용하세요. 일반적인 `curry`와 달리 마지막 인수부터 먼저 받아서 처리해요.

커링한 함수에 나중에 넘긴 인수는 앞서 넘긴 인수의 왼쪽에 붙어요. 한 번에 여러 인수를 넘기면 그 인수들은 넘긴 순서 그대로 들어가요. 그래서 아래 예시에서 `curriedSubtract(1)(2)(5)`는 `subtract(5, 2, 1)`을, `curriedSubtract(1)(2, 5)`는 `subtract(2, 5, 1)`을 호출해요.

```typescript
import { curryRight } from 'es-toolkit/compat';

function subtract(a, b, c) {
  return a - b - c;
}

const curriedSubtract = curryRight(subtract);

// 마지막 인수부터 채워요
console.log(curriedSubtract(1)(2)(5)); // 5 - 2 - 1 = 2
console.log(curriedSubtract(1, 2)(5)); // 5 - 1 - 2 = 2
console.log(curriedSubtract(1)(2, 5)); // 2 - 5 - 1 = -4
console.log(curriedSubtract(1, 2, 5)); // 1 - 2 - 5 = -6
```

`curry`는 첫 번째 인수부터, `curryRight`는 마지막 인수부터 채워요. 아래 예시에서 두 함수는 같은 `divide(12, 3, 2)`를 호출하지만, 인수를 넘기는 순서가 반대예요.

```typescript
import { curry, curryRight } from 'es-toolkit/compat';

function divide(a, b, c) {
  return a / b / c;
}

// 첫 번째 인수부터 채워요
const leftCurried = curry(divide);
console.log(leftCurried(12)(3)(2)); // 12 / 3 / 2 = 2

// 마지막 인수부터 채워요
const rightCurried = curryRight(divide);
console.log(rightCurried(2)(3)(12)); // 12 / 3 / 2 = 2
```

메인 라이브러리의 `curryRight`와 비교하면, 이 함수는 한 번에 여러 인수를 받을 수 있고 `curryRight.placeholder`도 지원해요. 메인 라이브러리의 `curryRight`는 한 번에 인수 하나만 받아서, `curriedMain(1, 2)`처럼 호출하면 `2`는 무시돼요.

```typescript
// compat 버전 (유연하지만 느림)
import { curryRight } from 'es-toolkit/compat';
const curriedCompat = curryRight(subtract);
curriedCompat(1, 2)(5); // 5 - 1 - 2 = 2
curriedCompat(1)(curryRight.placeholder, 3)(2); // 2 - 3 - 1 = -2

// 메인 라이브러리 버전 (더 빠름, 인수를 하나씩만 받음)
import { curryRight } from 'es-toolkit';
const curriedMain = curryRight(subtract);
curriedMain(1)(2)(5); // 5 - 2 - 1 = 2
curriedMain(1, 2)(5); // 2가 무시돼서 결과가 아니라 함수를 반환해요
```

`curryRight.placeholder`를 넘기면 그 자리를 비워 두고 다른 인수를 먼저 정할 수 있어요. 비워 둔 자리는 다음 호출에서 넘긴 인수로 채워져요. 아래 예시에서는 첫 번째 인수인 이름과 세 번째 인수인 시간을 먼저 정하고, 가운데 있는 행동은 나중에 넘겨요.

```typescript
import { curryRight } from 'es-toolkit/compat';

function formatMessage(name, action, time) {
  return `${name}님이 ${time}에 ${action}했어요`;
}

const curriedFormat = curryRight(formatMessage);

// 가운데 자리를 비워 두고 이름과 시간을 정해요
const formatMorningAction = curriedFormat('김철수', curryRight.placeholder, '오전 9시');

// 비워 둔 자리를 채워요
console.log(formatMorningAction('로그인')); // '김철수님이 오전 9시에 로그인했어요'
```

`arity`로 몇 개의 인수가 모여야 원래 함수를 호출할지 정할 수 있어요. 생략하면 `func.length`를 써요. 나머지 매개변수(`...words`)만 있는 함수는 `func.length`가 `0`이라 첫 호출에서 바로 실행되는데, `arity`를 `3`으로 정하면 인수 3개가 모일 때까지 기다려요.

```typescript
import { curryRight } from 'es-toolkit/compat';

function joinWords(...words) {
  return words.join(' ');
}

// 인수 3개가 모일 때까지 기다려요
const curriedJoin = curryRight(joinWords, 3);
console.log(curriedJoin('배워요')('커링을')('나는')); // '나는 커링을 배워요'
```

`curryRight.placeholder`가 필요 없다면 클로저로 직접 커링해도 돼요. 아래 두 함수는 같은 결과를 내지만, 클로저가 더 빨라요.

```typescript
import { curryRight } from 'es-toolkit/compat';

// curryRight로 커링해요
const curriedSubtract = curryRight((a, b, c) => a - b - c);

// 클로저로 직접 마지막 인수부터 받아요
const manualCurryRight = c => b => a => a - b - c;

console.log(curriedSubtract(1)(2)(5)); // 2
console.log(manualCurryRight(1)(2)(5)); // 2
```

뒤쪽 인수를 미리 정해 두고 재사용할 함수를 만들 때 유용해요. 아래 예시는 로그 함수의 시간과 레벨을 미리 정해서, 메시지만 넘기면 되는 `errorLog`와 `infoLog`를 만들어요.

```typescript
import { curryRight } from 'es-toolkit/compat';

function formatLog(message, level, timestamp) {
  return `[${timestamp}] ${level}: ${message}`;
}

const curriedLog = curryRight(formatLog);

// 시간과 레벨을 미리 정해 둬요
const todayLog = curriedLog('2025-01-01');
const errorLog = todayLog('ERROR');
const infoLog = todayLog('INFO');

console.log(errorLog('데이터베이스 연결 실패')); // '[2025-01-01] ERROR: 데이터베이스 연결 실패'
console.log(infoLog('서버 시작됨')); // '[2025-01-01] INFO: 서버 시작됨'
```

#### 파라미터

- `func` (`Function`): 오른쪽부터 커링할 함수예요.
- `arity` (`number`, 선택): 함수의 arity(인수 개수)예요. 생략하면 `func.length`를 사용해요.

#### 반환 값

(`Function & { placeholder: symbol }`): 오른쪽부터 커링된 함수를 반환해요. `placeholder` 속성으로 인수 위치를 제어할 수 있어요.
