# debounce

创建一个延迟函数调用的防抖函数。

```typescript
const debouncedFunc = debounce(func, debounceMs, options);
```

## 用法

### `debounce(func, debounceMs, options)`

当您想要将连续调用合并为一次时,请使用 `debounce`。防抖函数会在最后一次调用后等待指定时间才执行。这对于处理快速事件(如搜索框输入或窗口调整大小)很有用。

例如,假设以 50ms 的等待时间对函数进行 `debounce`。如下所示,在 0~80ms 持续调用时,函数会在最后一次调用 50ms 后的 130ms 执行一次。同样,在 300~320ms 持续调用时,函数会在 370ms 执行一次。

![等待时间为 50ms,在 0、20、40、60、80、300、320ms 调用时,debounce 在 130、370ms 执行。](/assets/debounce-timing.svg){.light-only}
![等待时间为 50ms,在 0、20、40、60、80、300、320ms 调用时,debounce 在 130、370ms 执行。](/assets/debounce-timing-dark.svg){.dark-only}

在代码中,用 `debounce` 包装函数,然后像平常一样调用包装后的函数。在下面的示例中,最后一次调用 1 秒后会输出日志。`cancel` 会取消等待中的执行,`flush` 会立即执行等待中的调用。

```typescript
import { debounce } from 'es-toolkit/function';

const debouncedFunction = debounce(() => {
  console.log('执行了');
}, 1000);

// 如果在 1 秒内没有再次调用,则打印 '执行了'
debouncedFunction();

// 取消之前的调用
debouncedFunction.cancel();

// 立即执行等待中的函数
debouncedFunction.flush();
```

可以在根据用户输入调用繁重 API(如搜索)时有效使用。

```typescript
const searchInput = document.getElementById('search');
const searchResults = debounce(async (query: string) => {
  const results = await fetchSearchResults(query);
  displayResults(results);
}, 300);

searchInput.addEventListener('input', e => {
  searchResults(e.target.value);
});
```

可以使用 [`AbortSignal`](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal) 取消防抖函数调用。

```typescript
const controller = new AbortController();
const debouncedWithSignalFunction = debounce(
  () => {
    console.log('Function executed');
  },
  1000,
  { signal: controller.signal }
);

// 如果在 1 秒内没有再次调用,则打印 '执行了'
debouncedWithSignalFunction();

// 取消防抖函数调用
controller.abort();
```

可以通过 `edges` 改变函数执行的时机。和前面的示例一样在 0~80ms 和 300~320ms 调用时,默认在调用停止 50ms 后的 130ms 和 370ms 执行。使用 `['leading']` 时在调用开始时立即执行,即 0ms 和 300ms。使用 `['leading', 'trailing']` 时两个时机都会执行,即 0ms、130ms、300ms、370ms。

![等待时间为 50ms,在 0、20、40、60、80、300、320ms 调用时,debounce 默认在 130、370ms 执行,edges: ['leading'] 时在 0、300ms 执行,edges: ['leading', 'trailing'] 时在 0、130、300、370ms 执行。](/assets/debounce-edges.svg){.light-only}
![等待时间为 50ms,在 0、20、40、60、80、300、320ms 调用时,debounce 默认在 130、370ms 执行,edges: ['leading'] 时在 0、300ms 执行,edges: ['leading', 'trailing'] 时在 0、130、300、370ms 执行。](/assets/debounce-edges-dark.svg){.dark-only}

#### 参数

- `func` (`F`): 要创建防抖函数的函数。
- `debounceMs`(`number`): 防抖延迟的毫秒数。
- `options` (`DebounceOptions`, 可选): 选项对象。
  - `signal` (`AbortSignal`, 可选): 用于取消防抖函数的可选 `AbortSignal`。
  - `edges` (`Array<'leading' | 'trailing'>`, 可选): 指示何时执行原始函数的数组。默认值为 `['trailing']`。
    - 如果包含 `'leading'`,则在首次调用防抖函数时立即执行原始函数。
    - 如果包含 `'trailing'`,则在最后一次调用防抖函数后等待 `debounceMs` 毫秒后执行原始函数。
    - 如果同时包含 `'leading'` 和 `'trailing'`,则原始函数会在延迟执行开始时和结束时都被调用。但是,要在两个时间点都被调用,防抖函数必须在 `debounceMs` 毫秒内至少被调用 2 次。因为不能通过一次调用防抖函数来调用原始函数两次。

#### 返回值

(`DebouncedFunction<F>`): 防抖函数,具有以下方法。

- `cancel()`: 取消预定的调用。
- `flush()`: 立即执行等待中的函数。
- `schedule()`: 重新安排函数执行。
