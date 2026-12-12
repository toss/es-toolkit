# debounce (Lodash 兼容性)

::: warning 请使用 `es-toolkit` 的 [`debounce`](../../../reference/function/debounce.md)

这个 `debounce` 函数由于复杂的 `maxWait` 处理和 Lodash 兼容的选项结构而存在开销。

请使用更快、更现代的 `es-toolkit` 的 [`debounce`](../../../reference/function/debounce.md)。

:::

创建一个防抖函数,延迟调用提供的函数,直到自上次调用后经过 `wait` 毫秒。

```typescript
const debouncedFunction = debounce(func, wait, options);
```

## 用法

### `debounce(func, wait, options)`

当您想要延迟函数调用时,使用 `debounce`。它对于防止搜索输入、滚动事件、按钮点击等中的过度调用很有用。

用 `debounce` 包装函数,然后像平常一样调用包装后的函数即可。在下面的示例中,300ms 内调用了三次,因此前两次调用不会执行,只会在最后一次调用 300ms 后以 `'Angular'` 执行一次。

```typescript
import { debounce } from 'es-toolkit/compat';

const searchFunction = debounce(query => {
  console.log('搜索:', query);
}, 300);

// 在 300ms 内连续调用
searchFunction('React');
searchFunction('Vue');
searchFunction('Angular');
// 300ms 后只输出 '搜索: Angular'
```

与主库的 `debounce` 相比,这个函数像 Lodash 一样通过 `leading` 和 `trailing` 选项决定执行时机,并且还支持 `maxWait` 选项。主库则用一个 `edges` 数组来表达相同的设置。下面两个函数都只在调用开始时执行。

```typescript
// compat 版本(Lodash 兼容,包含 maxWait 等额外选项)
import { debounce } from 'es-toolkit/compat';
const debouncedCompat = debounce(func, 300, {
  leading: true,
  trailing: false,
});

// 主库版本(更快、更简单)
import { debounce } from 'es-toolkit';
const debouncedMain = debounce(func, 300, {
  edges: ['leading'],
});
```

可以通过 `leading` 和 `trailing` 选项改变函数的执行时机。像默认值那样只有 `trailing` 为 `true` 时,会在调用停止并经过等待时间后执行。只有 `leading` 为 `true` 时,会在第一次调用时立即执行,等待时间内的后续调用会被忽略。两者都为 `true` 时,会在第一次调用时立即执行,如果在等待时间内再次被调用,还会在调用停止后再执行一次。

```typescript
import { debounce } from 'es-toolkit/compat';

const func = () => console.log('执行了');

// 第一次调用时立即执行,忽略后续调用
const leadingDebounce = debounce(func, 1000, { leading: true, trailing: false });
leadingDebounce(); // 立即输出 '执行了'
leadingDebounce(); // 被忽略

// 调用停止 1 秒后执行
const trailingDebounce = debounce(func, 1000, { trailing: true });
trailingDebounce();
trailingDebounce(); // 取消之前的计时器,重新等待 1 秒
// 1 秒后输出 '执行了'

// 第一次调用时立即执行,调用停止后再执行一次
const bothDebounce = debounce(func, 1000, {
  leading: true,
  trailing: true,
});
bothDebounce(); // 立即输出 '执行了'
bothDebounce();
// 1 秒后再输出一次 '执行了'
```

如果希望在持续调用期间也能执行函数,请使用 `maxWait`。例如,将 `wait` 设为 100ms,在 0~180ms 每 60ms 调用一次,函数要到调用停止后的 280ms 才会执行。设置 `maxWait: 150` 后,在调用仍在继续的 150ms 也会执行。

![等待时间为 100ms,在 0、60、120、180ms 调用时,debounce 只在 280ms 执行,使用 maxWait: 150 时在 150ms 也会执行。](/assets/debounce-max-wait.svg){.light-only}
![等待时间为 100ms,在 0、60、120、180ms 调用时,debounce 只在 280ms 执行,使用 maxWait: 150 时在 150ms 也会执行。](/assets/debounce-max-wait-dark.svg){.dark-only}

下面的示例每 100ms 调用一次函数。如果只设置 500ms 的 `wait`,在持续调用期间一次也不会执行,但由于 `maxWait` 设为 2000ms,每 2 秒会输出一次日志。

```typescript
import { debounce } from 'es-toolkit/compat';

// 保证至少每 2 秒执行一次
const debouncedWithMaxWait = debounce(() => console.log('已保存'), 500, { maxWait: 2000 });

// 即使快速连续调用,也会每 2 秒执行一次
setInterval(() => {
  debouncedWithMaxWait();
}, 100); // 每 100ms 调用一次,但每 2 秒输出 "已保存"
```

防抖函数带有 `cancel` 和 `flush` 方法。`cancel` 会取消等待中的执行,`flush` 会立即执行等待中的调用。在下面的示例中,第一次调用被 `cancel` 取消而不会执行,第二次调用通过 `flush` 立即执行,无需等待 1 秒。

```typescript
import { debounce } from 'es-toolkit/compat';

const debouncedFunc = debounce(() => {
  console.log('执行了');
}, 1000);

// 取消等待中的执行
debouncedFunc();
debouncedFunc.cancel();

// 立即执行等待中的调用
debouncedFunc();
debouncedFunc.flush(); // 立即输出 '执行了'
```

当您想把快速连续发生的事件合并为一次操作时很有用,例如根据用户输入调用搜索 API。下面的示例在输入停止 300ms 后,只用最后的输入值搜索一次。

```typescript
import { debounce } from 'es-toolkit/compat';

const searchInput = document.getElementById('search');

// 输入停止 300ms 后进行搜索
const debouncedSearch = debounce(query => {
  console.log('API 调用:', query);
}, 300);

searchInput.addEventListener('input', e => {
  debouncedSearch(e.target.value);
});
```

#### 参数

- `func` (`Function`): 要防抖的函数。
- `wait` (`number`, 可选): 要延迟的毫秒数。默认为 `0`。
- `options` (`DebounceSettings`, 可选): 选项对象。
  - `leading` (`boolean`): 如果为 `true`,则在延迟开始时执行函数。默认为 `false`。
  - `trailing` (`boolean`): 如果为 `true`,则在延迟结束时执行函数。默认为 `true`。
  - `maxWait` (`number`): 函数执行可以延迟的最大时间。默认为 `Infinity`。

#### 返回值

(`DebouncedFunc`): 返回防抖函数。它包含 `cancel()` 和 `flush()` 方法。
