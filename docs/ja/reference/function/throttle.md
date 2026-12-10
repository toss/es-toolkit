# throttle

関数を指定された時間ごとに最大1回だけ実行されるように制限します。

```typescript
const throttledFunc = throttle(func, throttleMs, options);
```

## 使用法

### `throttle(func, throttleMs, options?)`

関数呼び出しを一定の時間間隔で制限したい場合は `throttle` を使用します。スクロール、リサイズ、マウス移動のように頻繁に発生するイベントを処理する際にパフォーマンスを最適化するのに便利です。

呼び出し続けると、最初の呼び出しはすぐに実行され、その後は `throttleMs` ミリ秒ごとに1回、一定の間隔で実行されます。このとき、最も新しい呼び出しの引数が使われます。呼び出しをやめても最後の呼び出しは捨てられず、`throttleMs` ミリ秒以内に実行されるので、最後の値を取りこぼしません。

実行間隔を 50ms にすると、0ms の最初の呼び出しはすぐに実行されます。呼び出しが続くため、50ms と 100ms にそれぞれ直近の引数で実行されます。300ms の呼び出しから次の区間が始まり、320ms の呼び出しは 350ms に実行されます。灰色の棒は呼び出し、緑の点は実行を表します。点線は、実行時にどの呼び出しの引数が使われるかを示します。

![待機時間 50ms で 0、20、40、60、80、300、320ms に呼び出すと、throttle は 0、50、100、300、350ms に実行されます。](/assets/throttle-timing.svg){.light-only}
![待機時間 50ms で 0、20、40、60、80、300、320ms に呼び出すと、throttle は 0、50、100、300、350ms に実行されます。](/assets/throttle-timing-dark.svg){.dark-only}

```typescript
import { throttle } from 'es-toolkit/function';

// 基本的な使用法 (1秒ごとに最大1回実行)
const throttledLog = throttle(() => {
  console.log('関数が実行されました!');
}, 1000);

// 最初の呼び出し: 即座に実行
throttledLog(); // '関数が実行されました!' を出力

// 1秒以内の追加呼び出し: 無視されます
throttledLog();
throttledLog();

// 1秒後に最後の呼び出しが trailing として実行されます

// スクロールイベントの最適化
const handleScroll = throttle(() => {
  console.log('スクロール位置:', window.scrollY);
}, 100); // 100ms ごとに最大1回

window.addEventListener('scroll', handleScroll);

// API 呼び出しの最適化
const searchThrottled = throttle(async (query: string) => {
  const results = await fetch(`/api/search?q=${query}`);
  console.log('検索結果:', await results.json());
}, 300);

// 入力するたびに呼び出しても 300ms ごとにのみ実際の検索を実行
searchThrottled('hello');
searchThrottled('hello w');
searchThrottled('hello world');
```

`edges` で 50ms の区間のどの時点で実行するかを選べます。デフォルトでは最初の呼び出しがすぐに実行され、区間内に後続の呼び出しがあれば、最後の呼び出しが区間の終わりに実行されます。`['leading']` では最初の呼び出しだけが実行されます。`['trailing']` では区間の終わりに直近の呼び出しの引数で実行されます。灰色の棒は呼び出し、緑の点は実行を表します。

![待機時間 50ms で 0、20、40、60、80、300、320ms に呼び出すと、throttle はデフォルトでは 0、50、100、300、350ms に、edges: ['leading'] では 0、60、300ms に、edges: ['trailing'] では 50、100、350ms に実行されます。](/assets/throttle-edges.svg){.light-only}
![待機時間 50ms で 0、20、40、60、80、300、320ms に呼び出すと、throttle はデフォルトでは 0、50、100、300、350ms に、edges: ['leading'] では 0、60、300ms に、edges: ['trailing'] では 50、100、350ms に実行されます。](/assets/throttle-edges-dark.svg){.dark-only}

```typescript
import { throttle } from 'es-toolkit/function';

// leading のみ有効 (開始時のみ実行)
const leadingOnly = throttle(() => console.log('Leading only'), 1000, { edges: ['leading'] });

// trailing のみ有効 (終了時のみ実行)
const trailingOnly = throttle(() => console.log('Trailing only'), 1000, { edges: ['trailing'] });

leadingOnly(); // 即座に実行
leadingOnly(); // 無視されます
leadingOnly(); // 無視されます

trailingOnly(); // 即座には実行されません
trailingOnly(); // 無視されます
trailingOnly(); // 1秒後に実行されます
```

手動で制御することもできます。

```typescript
import { throttle } from 'es-toolkit/function';

const throttledFunc = throttle(() => console.log('実行されました'), 1000);

throttledFunc(); // 即座に実行
throttledFunc(); // 待機中

// 待機中の実行を即座に処理 (その後1秒間は再実行されない)
// 待機中の実行がなければ何もしない
throttledFunc.flush();

// 待機中の実行をキャンセル (次の呼び出しはすぐに実行される)
throttledFunc.cancel();
```

#### パラメータ

- `func` (`F`): 実行を制限する関数です。
- `throttleMs` (`number`): 実行を制限する時間間隔(ミリ秒)です。
- `options` (`ThrottleOptions`, オプション): 追加オプションです。
  - `signal` (`AbortSignal`, オプション): 関数実行をキャンセルできるシグナルです。
  - `edges` (`Array<'leading' | 'trailing'>`, オプション): 関数実行のタイミングを決定します。デフォルトは `['leading', 'trailing']` です。

#### 戻り値

(`ThrottledFunction<F>`): 実行が制限された新しい関数を返します。`cancel` と `flush` メソッドを含みます。
