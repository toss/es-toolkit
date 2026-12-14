# isJSONValue

检查给定值是否为有效的 JSON 值。

```typescript
const result = isJSONValue(value);
```

## 用法

### `isJSONValue(value)`

当您想确认某个值是否可序列化为 JSON 的有效值时，请使用 `isJSONValue`。根据 JSON 规范，有效值包括 `null`、对象、数组、字符串、数字、布尔值。此函数是其他 JSON 相关类型守卫的基础函数。

```typescript
import { isJSONValue } from 'es-toolkit/predicate';

// 原始 JSON 值
console.log(isJSONValue(null)); // true
console.log(isJSONValue('hello')); // true
console.log(isJSONValue(42)); // true
console.log(isJSONValue(true)); // true
console.log(isJSONValue(false)); // true

// 对象和数组（内部值也都必须有效）
console.log(isJSONValue({ name: 'John', age: 30 })); // true
console.log(isJSONValue([1, 2, 3, 'text'])); // true
console.log(isJSONValue([])); // true (空数组)
console.log(isJSONValue({})); // true (空对象)

// 嵌套结构
const complexData = {
  user: {
    name: 'Alice',
    active: true,
    scores: [95, 87, 92],
  },
  metadata: null,
};
console.log(isJSONValue(complexData)); // true
```

对于无法序列化为 JSON 的值，返回 `false`。函数、`undefined`、`Symbol`、`BigInt`，以及 `Date`、`RegExp` 等类实例，都是 JSON 规范中没有的类型。只要对象或数组中包含任何一个这样的值，该对象或数组也会返回 `false`。

```typescript
import { isJSONValue } from 'es-toolkit/predicate';

// undefined 不受 JSON 支持
console.log(isJSONValue(undefined)); // false

// 函数无法序列化为 JSON
console.log(isJSONValue(() => {})); // false
console.log(isJSONValue(function () {})); // false

// Symbol 不受 JSON 支持
console.log(isJSONValue(Symbol('test'))); // false

// Date 对象在 JSON 中必须转换为字符串
console.log(isJSONValue(new Date())); // false

// RegExp 对象也不受 JSON 支持
console.log(isJSONValue(/pattern/)); // false

// 包含函数或 undefined 的对象/数组
console.log(isJSONValue({ name: 'John', greet: () => {} })); // false
console.log(isJSONValue([1, 2, undefined])); // false

// BigInt 不受 JSON 支持
console.log(isJSONValue(BigInt(123))); // false
```

`isJSONValue` 是类型守卫，返回 `true` 时值会被缩小为 JSON 值类型。下面的示例只对通过检查的值使用 `JSON.stringify` 进行序列化，对于包含函数的对象等无法序列化的值则返回 `null`。

```typescript
import { isJSONValue } from 'es-toolkit/predicate';

function safeJsonStringify(data: unknown): string | null {
  if (isJSONValue(data)) {
    // data 被缩小为 JSON 值类型
    return JSON.stringify(data);
  }

  return null;
}

// 仅在是 JSON 值时进行序列化
console.log(safeJsonStringify({ name: 'test', values: [1, 2, 3] })); // '{"name":"test","values":[1,2,3]}'
console.log(safeJsonStringify({ name: 'test', callback: () => {} })); // null
```

与 [`isJSONObject`](./isJSONObject.md) 或 [`isJSONArray`](./isJSONArray.md) 一起使用，可以根据 JSON 值的种类分别处理。下面的示例先用 `isJSONValue` 确认是否为 JSON 值，然后如果是对象就输出键列表，如果是数组就输出长度，如果是其他原始值就直接输出该值。

```typescript
import { isJSONArray, isJSONObject, isJSONValue } from 'es-toolkit/predicate';

function describeJsonData(data: unknown) {
  if (!isJSONValue(data)) {
    throw new Error('Invalid JSON value');
  }

  // 根据 JSON 值的种类分别处理
  if (isJSONObject(data)) {
    console.log('是 JSON 对象:', Object.keys(data));
  } else if (isJSONArray(data)) {
    console.log('是 JSON 数组:', data.length, '个项目');
  } else {
    console.log('是原始 JSON 值:', data);
  }
}
```

只有有限的数字才返回 `true`。`Infinity`、`-Infinity`、`NaN` 会被 `JSON.stringify` 转换为 `null`，无法按原样保存，因此返回 `false`。空字符串、`0`、`false` 是有效的 JSON 值，因此返回 `true`。

```typescript
import { isJSONValue } from 'es-toolkit/predicate';

// 非有限数字返回 false
console.log(isJSONValue(Infinity)); // false
console.log(isJSONValue(-Infinity)); // false
console.log(isJSONValue(NaN)); // false

// 空值或假值也是 JSON 值
console.log(isJSONValue('')); // true
console.log(isJSONValue(0)); // true
console.log(isJSONValue(false)); // true
```

只有原型为 `Object.prototype` 或 `null` 的纯对象才返回 `true`。使用 `Object.create` 以其他对象为原型创建的对象返回 `false`。

```typescript
import { isJSONValue } from 'es-toolkit/predicate';

// 原型为 null 的对象返回 true
const bareObject = Object.create(null);
bareObject.own = 'property';
console.log(isJSONValue(bareObject)); // true

// 以其他对象为原型的对象返回 false
const derivedObject = Object.create({ inherited: 'value' });
derivedObject.own = 'property';
console.log(isJSONValue(derivedObject)); // false
```

#### 参数

- `value` (`unknown`): 要检查是否为有效 JSON 值的值。

#### 返回值

(`value is Record<string, any> | any[] | string | number | boolean | null`): 如果值为有效的 JSON 值则返回 `true`，否则返回 `false`。
