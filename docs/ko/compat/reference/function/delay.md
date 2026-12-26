# delay (Lodash 호환성)

::: warning `setTimeout`을 사용하세요

이 `delay` 함수는 `setTimeout`의 단순한 래퍼이지만 추가적인 타입 검증과 숫자 변환으로 인해 약간의 오버헤드가 있어요.

대신 더 빠르고 표준인 `setTimeout`을 직접 사용하세요.

:::

지정된 시간 후에 함수를 실행하는 타이머를 설정해요.

```typescript
const timerId = delay(func, wait, ...args);
```

## 사용법

### `delay(func, wait, ...args)`

함수 실행을 특정 시간만큼 지연시키고 싶을 때 `delay`를 사용하세요. 애니메이션 타이밍, 사용자 피드백 지연, 비동기 작업 스케줄링에서 유용해요.

`delay`에 실행할 함수와 기다릴 밀리초를 넘기면, 그 시간이 지난 뒤에 함수를 실행해요. 세 번째 인수부터는 함수를 실행할 때 인수로 그대로 전달돼요.

```typescript
import { delay } from 'es-toolkit/compat';

// 1초 후에 함수를 실행해요
delay(() => {
  console.log('1초 후 실행됨');
}, 1000);

// 2초 후에 '김철수'와 30을 인수로 넘겨서 실행해요
delay(
  (name, age) => {
    console.log(`안녕하세요, ${age}세 ${name}님!`);
  },
  2000,
  '김철수',
  30
);
// 2초 후 '안녕하세요, 30세 김철수님!'을 출력해요
```

`delay`는 `setTimeout`과 같은 순서로 함수, 대기 시간, 인수를 받아요. 그래서 이름만 바꿔서 `setTimeout`을 직접 쓸 수 있고, 인수를 넘기는 대신 화살표 함수로 감싸도 돼요.

```typescript
import { delay } from 'es-toolkit/compat';

// delay를 사용해요
const timerId1 = delay(myFunction, 1000, 'arg1', 'arg2');

// setTimeout을 직접 사용해요
const timerId2 = setTimeout(myFunction, 1000, 'arg1', 'arg2');

// 화살표 함수로 감싸서 setTimeout에 넘겨요
const timerId3 = setTimeout(() => myFunction('arg1', 'arg2'), 1000);
```

`delay`가 반환하는 값은 `setTimeout`의 타이머 ID와 같아요. 함수가 실행되기 전에 이 값을 `clearTimeout`에 넘기면 실행을 취소할 수 있어요.

```typescript
import { delay } from 'es-toolkit/compat';

const timerId = delay(() => {
  console.log('자동 저장됨');
}, 5000);

// 실행되기 전에 타이머를 취소해요
clearTimeout(timerId);
// '자동 저장됨'은 출력되지 않아요
```

#### 파라미터

- `func` (`Function`): 지연 후 실행할 함수예요.
- `wait` (`number`): 지연할 밀리초 수예요.
- `...args` (`Array<any>`): 함수 실행 시 전달할 인수들이에요.

#### 반환 값

(`number`): 타이머 ID를 반환해요. `clearTimeout()`으로 취소할 수 있어요.
