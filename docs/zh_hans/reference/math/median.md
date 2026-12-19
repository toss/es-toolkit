# median

计算数字数组的中位数。

```typescript
const middle = median(nums);
```

## 用法

### `median(nums)`

当您想求数字数组的中位数时,请使用 `median`。将数组按升序排序后,找到位于中间的值。对于具有奇数个元素的数组,返回正中间的值,对于具有偶数个元素的数组,返回中间两个值的平均值。

```typescript
import { median } from 'es-toolkit/math';

// 计算具有奇数个元素的数组的中位数
const oddNumbers = [1, 2, 3, 4, 5];
const oddResult = median(oddNumbers);
// oddResult 为 3 (排序数组 [1, 2, 3, 4, 5] 中的中间值)

// 计算具有偶数个元素的数组的中位数
const evenNumbers = [1, 2, 3, 4];
const evenResult = median(evenNumbers);
// evenResult 为 2.5 ((2 + 3) / 2 = 2.5)

// 未排序的数组会自动排序
const unordered = [3, 1, 4, 1, 5];
const unorderedResult = median(unordered);
// unorderedResult 为 3 (排序后 [1, 1, 3, 4, 5] 中的中间值)
```

如果给定空数组或数组包含 `NaN`,则返回 `NaN`。如果想忽略 `NaN`,请先将其过滤掉。

```typescript
import { median } from 'es-toolkit/math';

const emptyResult = median([]);
// emptyResult 为 NaN

const nanResult = median([1, NaN, 3]);
// nanResult 为 NaN

// 先过滤掉 NaN 再计算
const values = [1, NaN, 3, 5];
const ignoringNaN = median(values.filter(x => !Number.isNaN(x)));
// ignoringNaN 为 3 ([1, 3, 5] 中的中间值)
```

`Infinity` 和 `-Infinity` 会像其他数字一样排序。

```typescript
import { median } from 'es-toolkit/math';

const infinityResult = median([Infinity, 3, -Infinity, 1]);
// infinityResult 为 2 (排序数组 [-Infinity, 1, 3, Infinity] 中 (1 + 3) / 2)
```

#### 参数

- `nums` (`readonly number[]`): 要计算中位数的数字数组。

#### 返回值

(`number`): 返回数组中所有数字的中位数。如果数组为空或包含 `NaN`,则返回 `NaN`。
