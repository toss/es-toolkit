# curry (Lodash 兼容性)

::: warning 使用 `es-toolkit` 的 `curry` 或手动闭包
此 `curry` 函数由于复杂的占位符处理、参数个数验证和参数组合逻辑而运行缓慢。

如果不需要占位符，请改用更快的 `es-toolkit` 的 [`curry`](../../../reference/function/curry.md) 或简单闭包。
:::

对函数进行柯里化，使其可以一次接受一个参数或一次接受多个参数。

```typescript
const curriedFunction = curry(func, arity);
```

## 用法

### `curry(func, arity)`

当您想要对函数进行柯里化以便更容易地进行部分应用时，使用 `curry`。它对于逐步提供参数或使用占位符稍后在特定位置提供参数非常有用。

可以向柯里化后的函数逐个传递参数，也可以一次传递多个参数。当收到的参数个数达到原函数的参数个数时，才会调用原函数。在下面的示例中，无论如何拆分传递参数，只要 `1`、`2`、`3` 都已传入，就会调用 `add` 并返回 `6`。

```typescript
import { curry } from 'es-toolkit/compat';

function add(a, b, c) {
  return a + b + c;
}

const curriedAdd = curry(add);

// 拆分传递参数，结果也相同
console.log(curriedAdd(1)(2)(3)); // 6
console.log(curriedAdd(1, 2)(3)); // 6
console.log(curriedAdd(1)(2, 3)); // 6
console.log(curriedAdd(1, 2, 3)); // 6
```

与主库的 `curry` 相比，这个函数可以一次接受多个参数，并且还支持 `curry.placeholder`。主库的 `curry` 一次只接受一个参数，因此像 `curriedMain(1, 2)` 这样调用时，`2` 会被忽略。

```typescript
// compat 版本（灵活但较慢）
import { curry } from 'es-toolkit/compat';
const curriedCompat = curry(add);
curriedCompat(1, 2)(3); // 6
curriedCompat(1)(curry.placeholder, 3)(2); // 6

// 主库版本（更快，一次只接受一个参数）
import { curry } from 'es-toolkit';
const curriedMain = curry(add);
curriedMain(1)(2)(3); // 6
curriedMain(1, 2)(3); // 2 被忽略，因此返回的是函数而不是 6
```

传入 `curry.placeholder` 可以把该位置留空，先确定后面的参数。留空的位置会按顺序由下一次调用传入的参数从前往后填充。在下面的示例中，先确定第三个参数 `'!'`，之后再传入问候语和名字。

```typescript
import { curry } from 'es-toolkit/compat';

function greet(greeting, name, punctuation) {
  return `${greeting}, ${name}${punctuation}`;
}

const curriedGreet = curry(greet);

// 将前两个位置留空，只确定最后一个参数
const greetWithExclamation = curriedGreet(curry.placeholder, curry.placeholder, '!');
console.log(greetWithExclamation('Hello', 'John')); // 'Hello, John!'

// 确定第一个参数后，将第二个位置留空并确定第三个参数
const sayHello = curriedGreet('Hello');
console.log(sayHello(curry.placeholder, '~')('Jane')); // 'Hello, Jane~'
```

可以通过 `arity` 设置收集到多少个参数后才调用原函数。如果省略，则使用 `func.length`。只有剩余参数（`...words`）的函数的 `func.length` 为 `0`，所以会在第一次调用时立即执行，但如果将 `arity` 设为 `3`，就会等到收集到 3 个参数为止。

```typescript
import { curry } from 'es-toolkit/compat';

function joinWords(...words) {
  return words.join(' ');
}

// 省略 arity 时会立即执行
console.log(curry(joinWords)('I')); // 'I'

// 等到收集到 3 个参数为止
const curriedJoin = curry(joinWords, 3);
console.log(curriedJoin('I')('learn')('currying')); // 'I learn currying'
```

用 `new` 调用柯里化后的函数时，会将原函数作为构造函数调用。在下面的示例中，先创建一个已将 `city` 设为 `'Seoul'` 的构造函数，然后用 `new` 调用它来创建 `Person` 实例。

```typescript
import { curry } from 'es-toolkit/compat';

function Person(name, age, city) {
  this.name = name;
  this.age = age;
  this.city = city;
}

const CurriedPerson = curry(Person);
const SeoulPerson = CurriedPerson(curry.placeholder, curry.placeholder, 'Seoul');

// 用 new 调用会创建 Person 实例
const person = new SeoulPerson('John', 30);
console.log(person); // Person { name: 'John', age: 30, city: 'Seoul' }
```

如果不需要 `curry.placeholder`，也可以直接用闭包进行柯里化。下面两个函数的结果相同，但闭包更快。

```typescript
import { curry } from 'es-toolkit/compat';

// 用 curry 进行柯里化
const curriedAdd = curry((a, b, c) => a + b + c);

// 直接用闭包进行柯里化
const manualCurry = a => b => c => a + b + c;

console.log(curriedAdd(1)(2)(3)); // 6
console.log(manualCurry(1)(2)(3)); // 6
```

在预先传入常用参数来创建可复用的函数时很有用。下面的示例对转换数组的函数进行柯里化，创建只预先确定了转换方式的 `mapDouble` 和 `filterEven`。

```typescript
import { curry } from 'es-toolkit/compat';

const map = curry((fn, array) => array.map(fn));
const filter = curry((predicate, array) => array.filter(predicate));

// 只预先确定转换方式
const mapDouble = map(x => x * 2);
const filterEven = filter(x => x % 2 === 0);

const numbers = [1, 2, 3, 4, 5];
console.log(mapDouble(numbers)); // [2, 4, 6, 8, 10]
console.log(filterEven(numbers)); // [2, 4]
```

#### 参数

- `func` (`Function`): 要柯里化的函数。
- `arity` (`number`, 可选): 函数的参数个数。如果省略，使用 `func.length`。

#### 返回值

(`Function & { placeholder: symbol }`): 返回柯里化的函数。`placeholder` 属性允许您控制参数位置。
