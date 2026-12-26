# debounce (Lodash 호환성)

::: warning `es-toolkit`의 [`debounce`](../../../reference/function/debounce.md)를 사용하세요

이 `debounce` 함수는 복잡한 `maxWait` 처리와 Lodash 호환 옵션 구조로 인해 오버헤드가 있어요.

대신 더 빠르고 현대적인 `es-toolkit`의 [`debounce`](../../../reference/function/debounce.md)를 사용하세요.

:::

함수 호출을 지연시키고, 마지막 호출 후 지정된 시간이 경과한 후에만 실행되도록 하는 디바운스 함수를 만들어요.

```typescript
const debouncedFunction = debounce(func, wait, options);
```

## 사용법

### `debounce(func, wait, options)`

함수 호출을 지연시키고 싶을 때 `debounce`를 사용하세요. 검색 입력, 스크롤 이벤트, 버튼 클릭 등에서 과도한 호출을 방지할 때 유용해요.

`debounce`로 함수를 감싸고, 감싼 함수를 평소처럼 호출하면 돼요. 아래 예시에서는 300ms 안에 세 번 호출했기 때문에 앞의 두 호출은 실행되지 않고, 마지막 호출에서 300ms가 지난 뒤 `'앵귤러'`로 한 번만 실행돼요.

```typescript
import { debounce } from 'es-toolkit/compat';

const searchFunction = debounce(query => {
  console.log('검색:', query);
}, 300);

// 300ms 안에 연달아 호출해요
searchFunction('리액트');
searchFunction('뷰');
searchFunction('앵귤러');
// 300ms 후에 '검색: 앵귤러'만 출력돼요
```

메인 라이브러리의 `debounce`와 비교하면, 이 함수는 Lodash처럼 `leading`과 `trailing` 옵션으로 실행 시점을 정하고 `maxWait` 옵션도 지원해요. 메인 라이브러리에서는 같은 설정을 `edges` 배열 하나로 표현해요. 아래 두 함수는 모두 호출이 시작될 때만 실행돼요.

```typescript
// compat 버전 (Lodash 호환, maxWait 등 추가 옵션)
import { debounce } from 'es-toolkit/compat';
const debouncedCompat = debounce(func, 300, {
  leading: true,
  trailing: false,
});

// 메인 라이브러리 버전 (더 빠름, 간단함)
import { debounce } from 'es-toolkit';
const debouncedMain = debounce(func, 300, {
  edges: ['leading'],
});
```

`leading`과 `trailing` 옵션으로 함수가 실행되는 시점을 바꿀 수 있어요. 기본값처럼 `trailing`만 `true`이면 호출이 멈추고 대기 시간이 지난 뒤에 실행돼요. `leading`만 `true`이면 첫 호출에서 바로 실행되고, 대기 시간 안에 이어지는 호출은 무시돼요. 둘 다 `true`이면 첫 호출에서 바로 실행되고, 대기 시간 안에 다시 호출됐다면 호출이 멈춘 뒤에 한 번 더 실행돼요.

```typescript
import { debounce } from 'es-toolkit/compat';

const func = () => console.log('실행됨');

// 첫 호출에서 바로 실행하고, 이어지는 호출은 무시해요
const leadingDebounce = debounce(func, 1000, { leading: true, trailing: false });
leadingDebounce(); // 바로 '실행됨'을 출력해요
leadingDebounce(); // 무시돼요

// 호출이 멈추고 1초가 지난 뒤에 실행해요
const trailingDebounce = debounce(func, 1000, { trailing: true });
trailingDebounce();
trailingDebounce(); // 이전 타이머를 취소하고 1초를 다시 기다려요
// 1초 후 '실행됨'을 출력해요

// 첫 호출에서 바로 실행하고, 호출이 멈춘 뒤에 한 번 더 실행해요
const bothDebounce = debounce(func, 1000, {
  leading: true,
  trailing: true,
});
bothDebounce(); // 바로 '실행됨'을 출력해요
bothDebounce();
// 1초 후 '실행됨'을 한 번 더 출력해요
```

호출이 계속 이어지는 중에도 함수를 실행하려면 `maxWait`를 쓰세요. 예를 들어, `wait`를 100ms로 하고 0~180ms에 60ms마다 호출하면, 호출이 멈춘 뒤인 280ms가 되어서야 실행돼요. `maxWait: 150`을 설정하면 호출이 이어지는 중인 150ms에도 실행돼요.

![대기 시간 100ms로 0, 60, 120, 180ms에 호출하면 debounce는 280ms에만 실행되고, maxWait: 150이면 150ms에도 실행돼요.](/assets/debounce-max-wait.svg){.light-only}
![대기 시간 100ms로 0, 60, 120, 180ms에 호출하면 debounce는 280ms에만 실행되고, maxWait: 150이면 150ms에도 실행돼요.](/assets/debounce-max-wait-dark.svg){.dark-only}

아래 예시는 함수를 100ms마다 호출해요. `wait` 500ms만 설정하면 호출이 이어지는 동안 한 번도 실행되지 않지만, `maxWait`를 2000ms로 설정했기 때문에 2초마다 로그를 출력해요.

```typescript
import { debounce } from 'es-toolkit/compat';

// 최대 2초마다는 반드시 실행
const debouncedWithMaxWait = debounce(() => console.log('저장됨'), 500, { maxWait: 2000 });

// 빠르게 연속 호출해도 최대 2초마다는 실행됨
setInterval(() => {
  debouncedWithMaxWait();
}, 100); // 100ms마다 호출하지만 2초마다 "저장됨" 출력
```

디바운스된 함수에는 `cancel`과 `flush` 메서드가 있어요. `cancel`은 기다리던 실행을 취소하고, `flush`는 기다리던 실행을 바로 해요. 아래 예시에서 첫 호출은 `cancel`로 취소돼서 실행되지 않고, 두 번째 호출은 `flush`로 1초를 기다리지 않고 바로 실행돼요.

```typescript
import { debounce } from 'es-toolkit/compat';

const debouncedFunc = debounce(() => {
  console.log('실행됨');
}, 1000);

// 기다리던 실행을 취소해요
debouncedFunc();
debouncedFunc.cancel();

// 기다리던 실행을 바로 해요
debouncedFunc();
debouncedFunc.flush(); // 바로 '실행됨'을 출력해요
```

사용자 입력에 따라 검색 API를 호출할 때처럼, 빠르게 이어지는 이벤트를 한 번의 작업으로 합칠 때 유용해요. 아래 예시는 입력이 멈추고 300ms가 지나면 마지막 입력값으로 한 번만 검색해요.

```typescript
import { debounce } from 'es-toolkit/compat';

const searchInput = document.getElementById('search');

// 입력이 멈추고 300ms가 지나면 검색해요
const debouncedSearch = debounce(query => {
  console.log('API 호출:', query);
}, 300);

searchInput.addEventListener('input', e => {
  debouncedSearch(e.target.value);
});
```

#### 파라미터

- `func` (`Function`): 디바운스할 함수예요.
- `wait` (`number`, 선택): 지연할 밀리초 수예요. 기본값은 `0`이에요.
- `options` (`DebounceSettings`, 선택): 옵션 객체예요.
  - `leading` (`boolean`): `true`이면 지연 시작 시점에 함수를 실행해요. 기본값은 `false`예요.
  - `trailing` (`boolean`): `true`이면 지연 종료 시점에 함수를 실행해요. 기본값은 `true`예요.
  - `maxWait` (`number`): 함수 실행이 지연될 수 있는 최대 시간이에요. 기본값은 `Infinity`예요.

#### 반환 값

(`DebouncedFunc`): 디바운스된 함수를 반환해요. `cancel()`과 `flush()` 메서드가 포함되어 있어요.
