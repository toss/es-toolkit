# curry (Lodash 호환성)

::: warning `es-toolkit`의 `curry`나 수동 클로저를 사용하세요

이 `curry` 함수는 복잡한 placeholder 처리, arity 검증, 인수 합성 로직으로 인해 느리게 동작해요.

placeholder가 필요하지 않다면 대신 더 빠른 `es-toolkit`의 [`curry`](../../../reference/function/curry.md)나 간단한 클로저를 사용하세요.

:::

함수를 커링해서 인수를 하나씩 받거나 여러 개씩 받을 수 있는 함수를 만들어요.

```typescript
const curriedFunction = curry(func, arity);
```

## 사용법

### `curry(func, arity)`

함수를 커링해서 부분 적용을 쉽게 하고 싶을 때 `curry`를 사용하세요. 인수를 단계적으로 제공하거나 placeholder를 사용해서 특정 위치의 인수를 나중에 제공할 때 유용해요.

커링한 함수에는 인수를 하나씩 넘겨도 되고, 여러 개를 함께 넘겨도 돼요. 받은 인수가 원래 함수의 인수 개수만큼 모이면 그때 원래 함수를 호출해요. 아래 예시에서는 인수를 어떻게 나눠 넘기든 `1`, `2`, `3`이 모두 모이면 `add`가 호출돼서 `6`을 반환해요.

```typescript
import { curry } from 'es-toolkit/compat';

function add(a, b, c) {
  return a + b + c;
}

const curriedAdd = curry(add);

// 인수를 나눠서 넘겨도 결과는 같아요
console.log(curriedAdd(1)(2)(3)); // 6
console.log(curriedAdd(1, 2)(3)); // 6
console.log(curriedAdd(1)(2, 3)); // 6
console.log(curriedAdd(1, 2, 3)); // 6
```

메인 라이브러리의 `curry`와 비교하면, 이 함수는 한 번에 여러 인수를 받을 수 있고 `curry.placeholder`도 지원해요. 메인 라이브러리의 `curry`는 한 번에 인수 하나만 받아서, `curriedMain(1, 2)`처럼 호출하면 `2`는 무시돼요.

```typescript
// compat 버전 (유연하지만 느림)
import { curry } from 'es-toolkit/compat';
const curriedCompat = curry(add);
curriedCompat(1, 2)(3); // 6
curriedCompat(1)(curry.placeholder, 3)(2); // 6

// 메인 라이브러리 버전 (더 빠름, 인수를 하나씩만 받음)
import { curry } from 'es-toolkit';
const curriedMain = curry(add);
curriedMain(1)(2)(3); // 6
curriedMain(1, 2)(3); // 2가 무시돼서 6이 아니라 함수를 반환해요
```

`curry.placeholder`를 넘기면 그 자리를 비워 두고 뒤에 있는 인수부터 먼저 정할 수 있어요. 비워 둔 자리는 다음 호출에서 넘긴 인수로 앞에서부터 채워져요. 아래 예시에서는 세 번째 인수인 `'!'`를 먼저 정하고, 나중에 인사말과 이름을 넘겨요.

```typescript
import { curry } from 'es-toolkit/compat';

function greet(greeting, name, punctuation) {
  return `${greeting}, ${name}${punctuation}`;
}

const curriedGreet = curry(greet);

// 앞의 두 자리를 비워 두고 마지막 인수만 정해요
const greetWithExclamation = curriedGreet(curry.placeholder, curry.placeholder, '!');
console.log(greetWithExclamation('Hello', '김철수')); // 'Hello, 김철수!'

// 첫 번째 인수를 정한 뒤, 두 번째 자리를 비워 두고 세 번째 인수를 정해요
const sayHello = curriedGreet('Hello');
console.log(sayHello(curry.placeholder, '~')('이영희')); // 'Hello, 이영희~'
```

`arity`로 몇 개의 인수가 모여야 원래 함수를 호출할지 정할 수 있어요. 생략하면 `func.length`를 써요. 나머지 매개변수(`...words`)만 있는 함수는 `func.length`가 `0`이라 첫 호출에서 바로 실행되는데, `arity`를 `3`으로 정하면 인수 3개가 모일 때까지 기다려요.

```typescript
import { curry } from 'es-toolkit/compat';

function joinWords(...words) {
  return words.join(' ');
}

// arity를 생략하면 바로 실행돼요
console.log(curry(joinWords)('나는')); // '나는'

// 인수 3개가 모일 때까지 기다려요
const curriedJoin = curry(joinWords, 3);
console.log(curriedJoin('나는')('커링을')('배워요')); // '나는 커링을 배워요'
```

커링한 함수를 `new`로 호출하면 원래 함수를 생성자로 호출해요. 아래 예시에서는 `city`를 `'서울'`로 정해 둔 생성자를 만들고, `new`로 호출해서 `Person` 인스턴스를 만들어요.

```typescript
import { curry } from 'es-toolkit/compat';

function Person(name, age, city) {
  this.name = name;
  this.age = age;
  this.city = city;
}

const CurriedPerson = curry(Person);
const SeoulPerson = CurriedPerson(curry.placeholder, curry.placeholder, '서울');

// new로 호출하면 Person 인스턴스가 만들어져요
const person = new SeoulPerson('김철수', 30);
console.log(person); // Person { name: '김철수', age: 30, city: '서울' }
```

`curry.placeholder`가 필요 없다면 클로저로 직접 커링해도 돼요. 아래 두 함수는 같은 결과를 내지만, 클로저가 더 빨라요.

```typescript
import { curry } from 'es-toolkit/compat';

// curry로 커링해요
const curriedAdd = curry((a, b, c) => a + b + c);

// 클로저로 직접 커링해요
const manualCurry = a => b => c => a + b + c;

console.log(curriedAdd(1)(2)(3)); // 6
console.log(manualCurry(1)(2)(3)); // 6
```

자주 쓰는 인수를 미리 넘겨서 재사용할 함수를 만들 때 유용해요. 아래 예시는 배열을 변환하는 함수를 커링해서, 변환 방법만 정해 둔 `mapDouble`과 `filterEven`을 만들어요.

```typescript
import { curry } from 'es-toolkit/compat';

const map = curry((fn, array) => array.map(fn));
const filter = curry((predicate, array) => array.filter(predicate));

// 변환 방법만 미리 정해 둬요
const mapDouble = map(x => x * 2);
const filterEven = filter(x => x % 2 === 0);

const numbers = [1, 2, 3, 4, 5];
console.log(mapDouble(numbers)); // [2, 4, 6, 8, 10]
console.log(filterEven(numbers)); // [2, 4]
```

#### 파라미터

- `func` (`Function`): 커링할 함수예요.
- `arity` (`number`, 선택): 함수의 arity(인수 개수)예요. 생략하면 `func.length`를 사용해요.

#### 반환 값

(`Function & { placeholder: symbol }`): 커링된 함수를 반환해요. `placeholder` 속성으로 인수 위치를 제어할 수 있어요.
