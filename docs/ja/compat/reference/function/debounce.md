# debounce (Lodash 互換性)

::: warning `es-toolkit` の [`debounce`](../../../reference/function/debounce.md) を使用してください

この `debounce` 関数は、複雑な `maxWait` 処理と Lodash 互換のオプション構造によるオーバーヘッドがあります。

代わりに、より高速で現代的な `es-toolkit` の [`debounce`](../../../reference/function/debounce.md) を使用してください。

:::

関数呼び出しを遅延させ、最後の呼び出しから指定された時間が経過した後にのみ実行されるデバウンス関数を作成します。

```typescript
const debouncedFunction = debounce(func, wait, options);
```

## 使用法

### `debounce(func, wait, options)`

関数呼び出しを遅延させたい場合は `debounce` を使用してください。検索入力、スクロールイベント、ボタンクリックなどでの過度な呼び出しを防ぐのに便利です。

`debounce` で関数をラップし、ラップした関数を通常どおり呼び出します。下の例では 300ms 以内に 3 回呼び出しているので、最初の 2 回の呼び出しは実行されず、最後の呼び出しから 300ms 後に `'Angular'` で 1 回だけ実行されます。

```typescript
import { debounce } from 'es-toolkit/compat';

const searchFunction = debounce(query => {
  console.log('検索:', query);
}, 300);

// 300ms 以内に続けて呼び出します
searchFunction('React');
searchFunction('Vue');
searchFunction('Angular');
// 300ms 後に '検索: Angular' だけが出力されます
```

メインライブラリの `debounce` と比べると、この関数は Lodash と同じように `leading` と `trailing` オプションで実行タイミングを決め、`maxWait` オプションにも対応しています。メインライブラリでは同じ設定を `edges` 配列ひとつで表します。下の 2 つの関数はどちらも、呼び出しが始まったときにだけ実行されます。

```typescript
// compat バージョン(Lodash 互換、maxWait などの追加オプション)
import { debounce } from 'es-toolkit/compat';
const debouncedCompat = debounce(func, 300, {
  leading: true,
  trailing: false,
});

// メインライブラリバージョン(より高速でシンプル)
import { debounce } from 'es-toolkit';
const debouncedMain = debounce(func, 300, {
  edges: ['leading'],
});
```

`leading` と `trailing` オプションで、関数が実行されるタイミングを変えられます。デフォルトのように `trailing` だけが `true` なら、呼び出しが止まって待機時間が過ぎた後に実行されます。`leading` だけが `true` なら、最初の呼び出しですぐに実行され、待機時間内に続く呼び出しは無視されます。両方が `true` なら、最初の呼び出しですぐに実行され、待機時間内に再び呼び出された場合は、呼び出しが止まった後にもう一度実行されます。

```typescript
import { debounce } from 'es-toolkit/compat';

const func = () => console.log('実行されました');

// 最初の呼び出しですぐに実行し、続く呼び出しは無視します
const leadingDebounce = debounce(func, 1000, { leading: true, trailing: false });
leadingDebounce(); // すぐに '実行されました' と出力します
leadingDebounce(); // 無視されます

// 呼び出しが止まって 1 秒経った後に実行します
const trailingDebounce = debounce(func, 1000, { trailing: true });
trailingDebounce();
trailingDebounce(); // 前のタイマーをキャンセルし、再び 1 秒待ちます
// 1 秒後に '実行されました' と出力します

// 最初の呼び出しですぐに実行し、呼び出しが止まった後にもう一度実行します
const bothDebounce = debounce(func, 1000, {
  leading: true,
  trailing: true,
});
bothDebounce(); // すぐに '実行されました' と出力します
bothDebounce();
// 1 秒後にもう一度 '実行されました' と出力します
```

呼び出しが続いている間も関数を実行したい場合は `maxWait` を使います。例えば、`wait` を 100ms にして 0〜180ms に 60ms ごとに呼び出すと、呼び出しが止まった後の 280ms まで実行されません。`maxWait: 150` を設定すると、呼び出しが続いている途中の 150ms にも実行されます。

![待機時間 100ms で 0、60、120、180ms に呼び出すと、debounce は 280ms にだけ実行され、maxWait: 150 では 150ms にも実行されます。](/assets/debounce-max-wait.svg){.light-only}
![待機時間 100ms で 0、60、120、180ms に呼び出すと、debounce は 280ms にだけ実行され、maxWait: 150 では 150ms にも実行されます。](/assets/debounce-max-wait-dark.svg){.dark-only}

下の例では関数を 100ms ごとに呼び出します。`wait` 500ms だけだと呼び出しが続く間は一度も実行されませんが、`maxWait` を 2000ms にしているので 2秒ごとにログを出力します。

```typescript
import { debounce } from 'es-toolkit/compat';

// 最大2秒ごとには必ず実行
const debouncedWithMaxWait = debounce(() => console.log('保存されました'), 500, { maxWait: 2000 });

// 高速に連続呼び出しされても、最大2秒ごとに実行される
setInterval(() => {
  debouncedWithMaxWait();
}, 100); // 100ms ごとに呼び出されるが、2秒ごとに "保存されました" と出力
```

デバウンスされた関数には `cancel` と `flush` メソッドがあります。`cancel` は待機中の実行をキャンセルし、`flush` は待機中の実行をすぐに行います。下の例では、最初の呼び出しは `cancel` でキャンセルされて実行されず、2 回目の呼び出しは `flush` によって 1 秒待たずにすぐ実行されます。

```typescript
import { debounce } from 'es-toolkit/compat';

const debouncedFunc = debounce(() => {
  console.log('実行されました');
}, 1000);

// 待機中の実行をキャンセルします
debouncedFunc();
debouncedFunc.cancel();

// 待機中の実行をすぐに行います
debouncedFunc();
debouncedFunc.flush(); // すぐに '実行されました' と出力します
```

ユーザーの入力に応じて検索 API を呼び出すときのように、立て続けに起こるイベントを 1 回の処理にまとめたいときに便利です。下の例では、入力が止まって 300ms 経つと、最後の入力値で 1 回だけ検索します。

```typescript
import { debounce } from 'es-toolkit/compat';

const searchInput = document.getElementById('search');

// 入力が止まって 300ms 経つと検索します
const debouncedSearch = debounce(query => {
  console.log('API 呼び出し:', query);
}, 300);

searchInput.addEventListener('input', e => {
  debouncedSearch(e.target.value);
});
```

#### パラメータ

- `func` (`Function`): デバウンスする関数です。
- `wait` (`number`, オプション): 遅延するミリ秒数です。デフォルトは `0` です。
- `options` (`DebounceSettings`, オプション): オプションオブジェクトです。
  - `leading` (`boolean`): `true` の場合、遅延開始時点で関数を実行します。デフォルトは `false` です。
  - `trailing` (`boolean`): `true` の場合、遅延終了時点で関数を実行します。デフォルトは `true` です。
  - `maxWait` (`number`): 関数実行が遅延できる最大時間です。デフォルトは `Infinity` です。

#### 戻り値

(`DebouncedFunc`): デバウンスされた関数を返します。`cancel()` と `flush()` メソッドが含まれています。
