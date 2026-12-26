# isNil

检查值是否为 `null` 或 `undefined`。

```typescript
const result = isNil(value);
```

## 用法

### `isNil(value)`

当您想检查值是否为 `null` 或 `undefined` 时，请使用 `isNil`。

```typescript
import { isNil } from 'es-toolkit/predicate';

// null 或 undefined 值
console.log(isNil(null)); // true
console.log(isNil(undefined)); // true

// 其他值
console.log(isNil(0)); // false
console.log(isNil('')); // false
console.log(isNil(false)); // false
console.log(isNil([])); // false
console.log(isNil({})); // false
```

`isNil` 是类型守卫，因此 TypeScript 会在每个分支中缩小值的类型。在下面的示例中，类型为 `string | null | undefined` 的 `value` 在 `isNil` 返回 `true` 的分支中被缩小为 `null | undefined`，在 `else` 分支中被缩小为 `string`。因此可以在 `else` 分支中直接调用 `toUpperCase`。

```typescript
import { isNil } from 'es-toolkit/predicate';

function processValue(value: string | null | undefined) {
  if (isNil(value)) {
    // value 现在被缩小为 null | undefined 类型
    console.log('值为空');
  } else {
    // value 被缩小为 string 类型
    console.log(value.toUpperCase());
  }
}
```

#### 参数

- `value` (`unknown`): 要检查是否为 `null` 或 `undefined` 的值。

#### 返回值

(`value is null | undefined`): 如果值为 `null` 或 `undefined` 则返回 `true`，否则返回 `false`。
