# debounce

提供された関数の呼び出しを遅延させるデバウンスされた関数を生成します。

```typescript
const debouncedFunc = debounce(func, debounceMs, options);
```

## 使用法

### `debounce(func, debounceMs, options)`

連続した呼び出しを1つにまとめたいときに `debounce` を使用してください。デバウンスされた関数は、最後の呼び出し後、指定された時間が経過してから実行されます。検索入力やウィンドウサイズ変更のような高速なイベント処理に便利です。

![待機時間 50ms で 0、20、40、60、80、300、320ms に呼び出すと、debounce は 130、370ms に、throttle は 0、50、100、300、350ms に実行されます。](/assets/debounce-vs-throttle.svg){.light-only}
![待機時間 50ms で 0、20、40、60、80、300、320ms に呼び出すと、debounce は 130、370ms に、throttle は 0、50、100、300、350ms に実行されます。](/assets/debounce-vs-throttle-dark.svg){.dark-only}

待機時間が 50ms の例です。灰色の棒は呼び出し、緑の点は実行です。`debounce` は呼び出しが止まった後に1回実行され、`throttle` は呼び出しが続いている間、一定の間隔で実行されます。点線は、各実行が最も新しい呼び出しの引数を使うことを表しています。

```typescript
import { debounce } from 'es-toolkit/function';

const debouncedFunction = debounce(() => {
  console.log('実行されました');
}, 1000);

// 1秒以内に再度呼び出されなければ、'実行されました'をログに記録します
debouncedFunction();

// 前回の呼び出しをキャンセルします
debouncedFunction.cancel();

// 待機中の関数を即座に実行します
debouncedFunction.flush();
```

ユーザー入力に応じて検索のような重い API を呼び出す場合に便利です。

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

[`AbortSignal`](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal) を使用してデバウンスされた関数の呼び出しをキャンセルできます。

```typescript
const controller = new AbortController();
const debouncedWithSignalFunction = debounce(
  () => {
    console.log('Function executed');
  },
  1000,
  { signal: controller.signal }
);

// 1秒以内に再度呼び出されなければ、'実行されました'をログに記録します
debouncedWithSignalFunction();

// debounce 関数の呼び出しをキャンセルします
controller.abort();
```

`edges` で関数が実行されるタイミングを選べます。

![待機時間 50ms で 0、20、40、60、80、300、320ms に呼び出すと、debounce はデフォルトでは 130、370ms に、edges: ['leading'] では 0、300ms に、edges: ['leading', 'trailing'] では 0、130、300、370ms に実行されます。](/assets/debounce-edges.svg){.light-only}
![待機時間 50ms で 0、20、40、60、80、300、320ms に呼び出すと、debounce はデフォルトでは 130、370ms に、edges: ['leading'] では 0、300ms に、edges: ['leading', 'trailing'] では 0、130、300、370ms に実行されます。](/assets/debounce-edges-dark.svg){.dark-only}

待機時間が 50ms の例です。灰色の棒は呼び出し、緑の点は実行です。デフォルトでは、呼び出しが止まって 50ms 経過すると実行されます。`['leading']` では最初の呼び出しですぐに実行され、呼び出しが 50ms 止まるまで続く呼び出しは無視されます。`['leading', 'trailing']` では最初の呼び出しで実行され、呼び出しが止まって 50ms 経過するともう一度実行されます。

#### パラメータ

- `func` (`F`): デバウンスされた関数を作成する関数。
- `debounceMs`(`number`): デバウンスで遅延させるミリ秒。
- `options` (`DebounceOptions`, オプション): オプションオブジェクト。
  - `signal` (`AbortSignal`, オプション): デバウンスされた関数をキャンセルするためのオプションの `AbortSignal`。
  - `edges` (`Array<'leading' | 'trailing'>`, オプション): 元の関数をいつ実行するかを示す配列。デフォルトは `['trailing']` です。
    - `'leading'` が含まれている場合、デバウンスされた関数が最初に呼び出されたときに即座に元の関数を実行します。
    - `'trailing'` が含まれている場合、最後のデバウンスされた関数の呼び出しから `debounceMs` ミリ秒が経過した後に元の関数を実行します。
    - `'leading'` と `'trailing'` の両方が含まれている場合、元の関数は遅延の開始時と終了時の両方で呼び出されます。ただし、両方の時点で呼び出されるためには、デバウンスされた関数が `debounceMs` ミリ秒の間に少なくとも2回呼び出される必要があります。デバウンスされた関数を1回呼び出して元の関数を2回呼び出すことはできません。

#### 戻り値

(`DebouncedFunction<F>`): デバウンスされた関数で、次のメソッドを持っています。

- `cancel()`: 予定された呼び出しをキャンセルします。
- `flush()`: 待機中の関数を即座に実行します。
- `schedule()`: 関数の実行を再スケジュールします。
