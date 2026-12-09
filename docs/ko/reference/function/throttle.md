# throttle

함수를 정해진 시간마다 최대 한 번만 실행되도록 제한해요.

```typescript
const throttledFunc = throttle(func, throttleMs, options);
```

## 사용법

### `throttle(func, throttleMs, options?)`

함수 호출을 일정 시간 간격으로 제한하고 싶을 때 `throttle`을 사용하세요. 스크롤, 리사이즈, 마우스 이동 같은 자주 발생하는 이벤트를 처리할 때 성능을 최적화하는 데 유용해요.

`debounce`와 달리 throttle은 지정된 시간 동안 함수가 최소 한 번은 실행되도록 보장해요.

계속 호출하면 첫 호출은 바로 실행되고, 그 뒤로는 `throttleMs` 밀리초마다 한 번씩 일정한 간격으로 실행돼요. 이때 가장 최근 호출의 인자를 써요. 호출을 멈춰도 마지막 호출은 버려지지 않고 `throttleMs` 밀리초 안에 실행되기 때문에, 마지막 값을 놓치지 않아요.

![대기 시간 50ms로 0, 20, 40, 60, 80, 300, 320ms에 호출하면 debounce는 130, 370ms에, throttle은 0, 50, 100, 300, 350ms에 실행돼요.](/assets/debounce-vs-throttle.svg){.light-only}
![대기 시간 50ms로 0, 20, 40, 60, 80, 300, 320ms에 호출하면 debounce는 130, 370ms에, throttle은 0, 50, 100, 300, 350ms에 실행돼요.](/assets/debounce-vs-throttle-dark.svg){.dark-only}

대기 시간이 50ms인 예시예요. 회색 막대는 호출, 초록 점은 실행이에요. `debounce`는 호출이 멈춘 뒤에 한 번 실행되고, `throttle`은 호출이 이어지는 동안 일정한 간격으로 실행돼요. 점선은 각 실행이 가장 최근 호출의 인자를 쓴다는 걸 보여 줘요.

```typescript
import { throttle } from 'es-toolkit/function';

// 기본 사용법 (1초마다 최대 한 번 실행)
const throttledLog = throttle(() => {
  console.log('함수가 실행됐어요!');
}, 1000);

// 첫 번째 호출: 즉시 실행
throttledLog(); // '함수가 실행됐어요!' 출력

// 1초 내 추가 호출: 무시됨
throttledLog();
throttledLog();

// 1초 후에 마지막 호출이 trailing으로 실행됨

// 스크롤 이벤트 최적화
const handleScroll = throttle(() => {
  console.log('스크롤 위치:', window.scrollY);
}, 100); // 100ms마다 최대 한 번

window.addEventListener('scroll', handleScroll);

// API 호출 최적화
const searchThrottled = throttle(async (query: string) => {
  const results = await fetch(`/api/search?q=${query}`);
  console.log('검색 결과:', await results.json());
}, 300);

// 입력할 때마다 호출해도 300ms마다만 실제 검색 실행
searchThrottled('hello');
searchThrottled('hello w');
searchThrottled('hello world');
```

leading과 trailing 옵션을 조정할 수 있어요.

![대기 시간 50ms로 0, 20, 40, 60, 80, 300, 320ms에 호출하면 throttle은 기본값일 때 0, 50, 100, 300, 350ms에, edges: ['leading']일 때 0, 60, 300ms에, edges: ['trailing']일 때 50, 100, 350ms에 실행돼요.](/assets/throttle-edges.svg){.light-only}
![대기 시간 50ms로 0, 20, 40, 60, 80, 300, 320ms에 호출하면 throttle은 기본값일 때 0, 50, 100, 300, 350ms에, edges: ['leading']일 때 0, 60, 300ms에, edges: ['trailing']일 때 50, 100, 350ms에 실행돼요.](/assets/throttle-edges-dark.svg){.dark-only}

회색 막대는 위와 같은 호출, 초록 점은 실행이에요. 기본값에서는 호출한 순간에도, 50ms가 지난 뒤에도 실행돼요. `['leading']`이면 호출한 순간에만 실행되고, 그 뒤 50ms 동안 들어온 호출은 버려요. `['trailing']`이면 바로 실행하지 않고 50ms가 지난 뒤에만 실행돼요.

```typescript
import { throttle } from 'es-toolkit/function';

// leading만 활성화 (시작 시에만 실행)
const leadingOnly = throttle(() => console.log('Leading only'), 1000, { edges: ['leading'] });

// trailing만 활성화 (끝날 때만 실행)
const trailingOnly = throttle(() => console.log('Trailing only'), 1000, { edges: ['trailing'] });

leadingOnly(); // 즉시 실행
leadingOnly(); // 무시됨
leadingOnly(); // 무시됨

trailingOnly(); // 즉시 실행되지 않음
trailingOnly(); // 무시됨
trailingOnly(); // 1초 후 실행됨
```

수동으로 제어할 수도 있어요.

```typescript
import { throttle } from 'es-toolkit/function';

const throttledFunc = throttle(() => console.log('실행됨'), 1000);

throttledFunc(); // 즉시 실행
throttledFunc(); // 대기 중

// 대기 중인 실행을 즉시 처리 (이후 1초 동안은 다시 실행되지 않음)
// 대기 중인 실행이 없으면 아무 일도 하지 않음
throttledFunc.flush();

// 대기 중인 실행을 취소 (다음 호출은 바로 실행됨)
throttledFunc.cancel();
```

#### 파라미터

- `func` (`F`): 실행을 제한할 함수예요.
- `throttleMs` (`number`): 실행을 제한할 시간 간격(밀리초)이에요.
- `options` (`ThrottleOptions`, 선택): 추가 옵션이에요.
  - `signal` (`AbortSignal`, 선택): 함수 실행을 취소할 수 있는 시그널이에요.
  - `edges` (`Array<'leading' | 'trailing'>`, 선택): 함수 실행 타이밍을 결정해요. 기본값은 `['leading', 'trailing']`이에요.

#### 반환 값

(`ThrottledFunction<F>`): 실행이 제한된 새로운 함수를 반환해요. `cancel`과 `flush` 메서드를 포함해요.
