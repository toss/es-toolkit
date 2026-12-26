# throttle

関数を指定された時間ごとに最大1回だけ実行されるように制限します。

```typescript
const throttledFunc = throttle(func, throttleMs, options);
```

## 使用法

### `throttle(func, throttleMs, options?)`

関数呼び出しを一定の時間間隔で制限したい場合は `throttle` を使用します。スクロール、リサイズ、マウス移動のように頻繁に発生するイベントを処理する際にパフォーマンスを最適化するのに便利です。

呼び出し続けると、最初の呼び出しはすぐに実行され、その後は `throttleMs` ミリ秒ごとに1回、一定の間隔で実行されます。このとき、最も新しい呼び出しの引数が使われます。呼び出しをやめても最後の呼び出しは捨てられず、`throttleMs` ミリ秒以内に実行されるので、最後の値を取りこぼしません。

例えば、実行間隔を 50ms にして `throttle` する場合を考えてみましょう。次のように 0〜80ms に呼び出しが続くと、0ms、50ms、100ms に関数が実行されます。同様に 300〜320ms に呼び出しが続くと、300ms と 350ms に実行されます。

![待機時間 50ms で 0、20、40、60、80、300、320ms に呼び出すと、throttle は 0、50、100、300、350ms に実行されます。](/assets/throttle-timing.svg){.light-only}
![待機時間 50ms で 0、20、40、60、80、300、320ms に呼び出すと、throttle は 0、50、100、300、350ms に実行されます。](/assets/throttle-timing-dark.svg){.dark-only}

コードでは、`throttle` で関数を包み、包んだ関数を普段どおりに呼び出します。下の例では、最初の呼び出しはすぐにログを出力し、その後 1秒以内の呼び出しは 1秒経ったときに最も新しい呼び出しで1回実行されます。スクロールイベントや検索リクエストを減らすときも同じように使います。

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

`edges` で関数が実行されるタイミングを変えられます。デフォルトの `['leading', 'trailing']` では、上で見たように呼び出した瞬間にも、待った後にも実行されます。

`['leading']` では 呼び出した瞬間にだけ実行され、0ms、60ms、300ms に実行されます。0ms に実行した後は 50ms まで待ち、その間に来た 20ms と 40ms の呼び出しは捨てられます。待ち時間が終わった後に最初に来た新しい呼び出しが 60ms の呼び出しなので、このときすぐに実行されます。同じ理由で 80ms と 320ms の呼び出しは捨てられ、最後の呼び出しは実行されません。

![待機時間 50ms で 0、20、40、60、80、300、320ms に呼び出すと、edges: ['leading'] の throttle は 0、60、300ms に実行されます。](/assets/throttle-leading.svg){.light-only}
![待機時間 50ms で 0、20、40、60、80、300、320ms に呼び出すと、edges: ['leading'] の throttle は 0、60、300ms に実行されます。](/assets/throttle-leading-dark.svg){.dark-only}

`['trailing']` では呼び出した瞬間には実行されず、50ms 待ってから最も新しい呼び出しで実行され、50ms、100ms、350ms に実行されます。0ms の呼び出しが来ると 50ms まで待ち、その間で最も新しい 40ms の呼び出しで実行します。続けてもう一度待ち、100ms に 80ms の呼び出しで実行します。300ms からの呼び出しも同様に、350ms に 320ms の呼び出しで1回実行されます。

![待機時間 50ms で 0、20、40、60、80、300、320ms に呼び出すと、edges: ['trailing'] の throttle は 50、100、350ms に実行されます。](/assets/throttle-trailing.svg){.light-only}
![待機時間 50ms で 0、20、40、60、80、300、320ms に呼び出すと、edges: ['trailing'] の throttle は 50、100、350ms に実行されます。](/assets/throttle-trailing-dark.svg){.dark-only}

下の例では間隔を 1秒にしています。`leadingOnly` は最初の呼び出しだけをすぐに実行し、続く2回の呼び出しは無視します。`trailingOnly` はすぐには実行せず、1秒経つと1回実行します。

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
