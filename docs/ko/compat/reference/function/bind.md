# bind (Lodash 호환성)

::: warning `Function.prototype.bind()`를 사용하세요

이 `bind` 함수는 복잡한 placeholder 처리, 생성자 함수 검사, 인수 병합 로직으로 인해 느리게 동작해요. placeholder가 필요하지 않다면 네이티브 `Function.prototype.bind()`가 더 빠르고 간단해요.

대신 더 빠르고 표준인 `Function.prototype.bind()`를 사용하세요.

:::

함수의 `this` 컨텍스트를 고정하고 일부 인수를 미리 제공하는 함수를 만들어요.

```typescript
const boundFunction = bind(func, thisObj, ...partialArgs);
```

## 사용법

### `bind(func, thisObj, ...partialArgs)`

함수의 `this` 컨텍스트를 고정하거나 일부 인수를 미리 제공하고 싶을 때 `bind`를 사용하세요. 특히 placeholder를 사용해서 특정 위치의 인수를 나중에 제공하고 싶을 때 유용해요.

`bind`에 함수와 `this`로 쓸 객체, 미리 넘길 인수를 넘기면 새 함수를 반환해요. 반환된 함수를 호출하면 미리 넘긴 인수 뒤에 새로 넘긴 인수가 붙어서 원래 함수가 호출돼요. 아래 예시에서는 `this`가 `object`로, 첫 번째 인수가 `'안녕하세요'`로 고정돼요.

```typescript
import { bind } from 'es-toolkit/compat';

function greet(greeting, punctuation) {
  return greeting + ' ' + this.user + punctuation;
}

const object = { user: '김철수' };
const boundGreet = bind(greet, object, '안녕하세요');

// 마지막 인수만 넘겨요
console.log(boundGreet('!')); // '안녕하세요 김철수!'
console.log(boundGreet('~')); // '안녕하세요 김철수~'
```

`bind.placeholder`를 쓰지 않는다면 네이티브 `Function.prototype.bind()`와 결과가 같아요. 네이티브 `bind`가 더 빠르니, 이럴 때는 네이티브 `bind`를 쓰세요.

```typescript
import { bind } from 'es-toolkit/compat';

// compat의 bind를 써요
const boundGreet1 = bind(greet, object, '안녕하세요');

// 네이티브 bind를 써요 (더 빠름)
const boundGreet2 = greet.bind(object, '안녕하세요');

console.log(boundGreet1('!')); // '안녕하세요 김철수!'
console.log(boundGreet2('!')); // '안녕하세요 김철수!'
```

`bind.placeholder`를 넘기면 그 자리를 비워 두고 뒤에 있는 인수를 먼저 정할 수 있어요. 비워 둔 자리는 반환된 함수를 호출할 때 넘긴 인수로 앞에서부터 채워져요. 아래 예시에서는 마지막 인수인 `'점'`만 미리 정하고, 앞의 세 인수는 호출할 때 넘겨요.

```typescript
import { bind } from 'es-toolkit/compat';

function calculate(operation, a, b, suffix) {
  return `${a} ${operation} ${b} = ${operation === '+' ? a + b : a - b}${suffix}`;
}

// 앞의 세 자리를 비워 두고 마지막 인수만 정해요
const calcWithSuffix = bind(calculate, null, bind.placeholder, bind.placeholder, bind.placeholder, '점');

console.log(calcWithSuffix('+', 5, 3)); // '5 + 3 = 8점'
console.log(calcWithSuffix('-', 10, 4)); // '10 - 4 = 6점'
```

반환된 함수를 `new`로 호출하면 `this`로 넘긴 값은 무시되고 원래 함수를 생성자로 호출해요. 아래 예시에서는 `city`를 `'서울'`로 정해 둔 생성자를 만들고, `new`로 호출해서 `Person` 인스턴스를 만들어요.

```typescript
import { bind } from 'es-toolkit/compat';

function Person(name, age, city) {
  this.name = name;
  this.age = age;
  this.city = city;
}

const SeoulPerson = bind(Person, null, bind.placeholder, bind.placeholder, '서울');

// new로 호출하면 Person 인스턴스가 만들어져요
const person = new SeoulPerson('김철수', 30);
console.log(person); // Person { name: '김철수', age: 30, city: '서울' }
```

콜백으로 넘길 함수의 인수를 일부 고정할 때 유용해요. 아래 예시는 `parseInt`의 두 번째 인수인 기수를 `10`으로 고정해요. 그래서 `map`이 넘기는 인덱스가 기수로 쓰이지 않고, 모든 문자열을 10진수로 바꿔요.

```typescript
import { bind } from 'es-toolkit/compat';

// 첫 번째 자리는 비워 두고 기수를 10으로 고정해요
const parseDecimal = bind(parseInt, null, bind.placeholder, 10);

console.log(['1', '2', '3'].map(parseDecimal)); // [1, 2, 3]

// parseInt를 그대로 넘기면 인덱스가 기수로 쓰여요
console.log(['1', '2', '3'].map(parseInt)); // [1, NaN, NaN]
```

#### 파라미터

- `func` (`Function`): 바인딩할 함수예요.
- `thisObj` (`any`, 선택): 함수에 바인딩할 `this` 값이에요.
- `...partialArgs` (`Array<any>`): 미리 제공할 인수들이에요. `bind.placeholder`를 사용해서 나중에 제공할 위치를 지정할 수 있어요.

#### 반환 값

(`Function`): `this`가 고정되고 일부 인수가 미리 적용된 새로운 함수를 반환해요.
