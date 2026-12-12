# bind (Lodash 兼容性)

::: warning 请使用 `Function.prototype.bind()`

这个 `bind` 函数由于复杂的占位符处理、构造函数检查和参数合并逻辑而运行缓慢。如果不需要占位符，原生 `Function.prototype.bind()` 更快更简单。

请使用更快且标准的 `Function.prototype.bind()`。

:::

创建一个固定 `this` 上下文并预先提供部分参数的函数。

```typescript
const boundFunction = bind(func, thisObj, ...partialArgs);
```

## 用法

### `bind(func, thisObj, ...partialArgs)`

当您想要固定函数的 `this` 上下文或预先提供部分参数时，使用 `bind`。当您想使用占位符在特定位置稍后提供参数时特别有用。

向 `bind` 传入函数、用作 `this` 的对象以及预先提供的参数，它会返回一个新函数。调用返回的函数时，新传入的参数会接在预先提供的参数之后，然后调用原函数。在下面的示例中，`this` 被固定为 `object`，第一个参数被固定为 `'你好'`。

```typescript
import { bind } from 'es-toolkit/compat';

function greet(greeting, punctuation) {
  return greeting + ' ' + this.user + punctuation;
}

const object = { user: '张三' };
const boundGreet = bind(greet, object, '你好');

// 只传入最后一个参数
console.log(boundGreet('!')); // '你好 张三!'
console.log(boundGreet('~')); // '你好 张三~'
```

如果不使用 `bind.placeholder`，结果与原生的 `Function.prototype.bind()` 相同。原生 `bind` 更快，所以这种情况下请使用原生 `bind`。

```typescript
import { bind } from 'es-toolkit/compat';

// 使用 compat 的 bind
const boundGreet1 = bind(greet, object, '你好');

// 使用原生 bind（更快）
const boundGreet2 = greet.bind(object, '你好');

console.log(boundGreet1('!')); // '你好 张三!'
console.log(boundGreet2('!')); // '你好 张三!'
```

传入 `bind.placeholder` 可以把该位置留空，先确定后面的参数。留空的位置会在调用返回的函数时，由传入的参数从前往后填充。在下面的示例中，只预先确定最后一个参数 `'分'`，前三个参数在调用时传入。

```typescript
import { bind } from 'es-toolkit/compat';

function calculate(operation, a, b, suffix) {
  return `${a} ${operation} ${b} = ${operation === '+' ? a + b : a - b}${suffix}`;
}

// 将前三个位置留空，只确定最后一个参数
const calcWithSuffix = bind(calculate, null, bind.placeholder, bind.placeholder, bind.placeholder, '分');

console.log(calcWithSuffix('+', 5, 3)); // '5 + 3 = 8分'
console.log(calcWithSuffix('-', 10, 4)); // '10 - 4 = 6分'
```

用 `new` 调用返回的函数时，作为 `this` 传入的值会被忽略，原函数会作为构造函数被调用。在下面的示例中，先创建一个已将 `city` 设为 `'首尔'` 的构造函数，然后用 `new` 调用它来创建 `Person` 实例。

```typescript
import { bind } from 'es-toolkit/compat';

function Person(name, age, city) {
  this.name = name;
  this.age = age;
  this.city = city;
}

const SeoulPerson = bind(Person, null, bind.placeholder, bind.placeholder, '首尔');

// 用 new 调用会创建 Person 实例
const person = new SeoulPerson('张三', 30);
console.log(person); // Person { name: '张三', age: 30, city: '首尔' }
```

在固定作为回调传入的函数的部分参数时很有用。下面的示例将 `parseInt` 的第二个参数（基数）固定为 `10`。这样 `map` 传入的索引就不会被用作基数，所有字符串都会按十进制转换。

```typescript
import { bind } from 'es-toolkit/compat';

// 第一个位置留空，将基数固定为 10
const parseDecimal = bind(parseInt, null, bind.placeholder, 10);

console.log(['1', '2', '3'].map(parseDecimal)); // [1, 2, 3]

// 直接传入 parseInt 时，索引会被用作基数
console.log(['1', '2', '3'].map(parseInt)); // [1, NaN, NaN]
```

#### 参数

- `func` (`Function`): 要绑定的函数。
- `thisObj` (`any`, 可选): 要绑定到函数的 `this` 值。
- `...partialArgs` (`Array<any>`): 要预先提供的参数。可以使用 `bind.placeholder` 来指定稍后提供的位置。

#### 返回值

(`Function`): 返回一个 `this` 已固定且部分参数已预先应用的新函数。
