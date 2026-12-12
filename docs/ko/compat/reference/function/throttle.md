# throttle (Lodash 호환성)

::: warning `es-toolkit`의 `throttle`을 사용하세요

대신 더 빠르고 현대적인 `es-toolkit`의 [throttle](../../../reference/function/throttle.md)을 사용하세요.

:::

함수 호출을 지정된 시간 간격마다 최대 한 번만 실행되도록 제한해요.

```typescript
const throttledFunc = throttle(func, wait, options);
```

## 사용법

### `throttle(func, wait, options)`

함수 호출을 지정된 시간 간격마다 최대 한 번만 실행되도록 제한하고 싶을 때 `throttle`을 사용하세요. 이벤트 핸들러나 API 호출 빈도를 제한할 때 유용해요.

예를 들어, `wait`를 50ms로 해서 `throttle`하는 상황을 생각해 볼게요. 다음과 같이 0~80ms와 300~320ms에 호출이 이어지면 0ms, 50ms, 110ms, 300ms, 350ms에 함수가 실행돼요.

![대기 시간 50ms로 0, 20, 40, 60, 80, 300, 320ms에 호출하면 throttle은 0, 50, 110, 300, 350ms에 실행돼요.](/assets/compat-throttle-timing.svg){.light-only}
![대기 시간 50ms로 0, 20, 40, 60, 80, 300, 320ms에 호출하면 throttle은 0, 50, 110, 300, 350ms에 실행돼요.](/assets/compat-throttle-timing-dark.svg){.dark-only}

`leading`과 `trailing` 옵션으로 함수가 실행되는 시점을 바꿀 수 있어요. 두 옵션의 기본값은 모두 `true`예요.

`leading: false`이면 호출한 순간에는 실행하지 않고, 50ms를 기다린 뒤 가장 최근 호출로 실행해서 50ms, 110ms, 350ms에 실행돼요. 0ms 호출이 들어오면 50ms까지 기다렸다가 40ms 호출로 실행해요. 그다음 기다림은 다음 호출인 60ms부터 다시 시작해서, 110ms에 80ms 호출로 실행해요. 300ms부터의 호출도 350ms에 320ms 호출로 한 번 실행돼요.

![대기 시간 50ms로 0, 20, 40, 60, 80, 300, 320ms에 호출하면 leading: false인 throttle은 50, 110, 350ms에 실행돼요.](/assets/compat-throttle-leading-false.svg){.light-only}
![대기 시간 50ms로 0, 20, 40, 60, 80, 300, 320ms에 호출하면 leading: false인 throttle은 50, 110, 350ms에 실행돼요.](/assets/compat-throttle-leading-false-dark.svg){.dark-only}

`trailing: false`이면 호출한 순간에만 실행돼서 0ms, 60ms, 300ms에 실행돼요. 0ms에 실행한 뒤 50ms까지는 기다리면서 그사이 들어온 20ms, 40ms 호출은 버려요. 기다림이 끝난 뒤 처음 들어온 새 호출이 60ms 호출이라서 이때 바로 실행돼요. 같은 이유로 80ms와 320ms 호출은 버려져서, 마지막 호출은 실행되지 않아요.

![대기 시간 50ms로 0, 20, 40, 60, 80, 300, 320ms에 호출하면 trailing: false인 throttle은 0, 60, 300ms에 실행돼요.](/assets/compat-throttle-trailing-false.svg){.light-only}
![대기 시간 50ms로 0, 20, 40, 60, 80, 300, 320ms에 호출하면 trailing: false인 throttle은 0, 60, 300ms에 실행돼요.](/assets/compat-throttle-trailing-false-dark.svg){.dark-only}

코드로는 `throttle`로 함수를 감싸고, 필요하면 옵션에 `leading`이나 `trailing`을 넘겨요. 아래 예시에서 `throttledLog`는 1초에 최대 한 번 실행돼요. `throttledScroll`은 스크롤 이벤트가 들어오면 100ms에 최대 한 번 바로 실행되고, 끝날 때는 실행하지 않아요.

```typescript
import { throttle } from 'es-toolkit/compat';

// 기본 사용법 - 1초마다 최대 한 번 실행
const throttledLog = throttle(() => {
  console.log('이벤트 발생!');
}, 1000);

// 옵션을 사용한 예시
const throttledScroll = throttle(handleScroll, 100, {
  leading: true, // 처음에 바로 실행
  trailing: false, // 마지막에 실행하지 않음
});

window.addEventListener('scroll', throttledScroll);
```

스크롤 이벤트나 리사이즈 이벤트처럼 빠르게 발생하는 이벤트를 처리할 때 성능을 위해 필수적이에요.

#### 파라미터

- `func` (`Function`): 스로틀링할 함수예요.
- `wait` (`number`, 선택): 밀리세컨드 단위의 대기 시간이에요. 기본값은 `0`이에요.
- `options` (`ThrottleSettings`, 선택): 스로틀링 옵션이에요.
  - `leading` (`boolean`): 첫 번째 호출에서 바로 실행할지 여부예요. 기본값은 `true`예요.
  - `trailing` (`boolean`): 마지막 호출 후에 실행할지 여부예요. 기본값은 `true`예요.

#### 반환 값

(`DebouncedFunc`): 스로틀링된 함수를 반환해요. `cancel()` 메소드로 대기 중인 실행을 취소할 수 있어요.
