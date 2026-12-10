# throttle (Lodash 互換性)

::: warning `es-toolkit` の `throttle` を使用してください

代わりに、より高速で現代的な `es-toolkit` の [throttle](../../../reference/function/throttle.md) を使用してください。

:::

関数呼び出しを指定された時間間隔で最大1回実行されるように制限します。

```typescript
const throttledFunc = throttle(func, wait, options);
```

## 使用法

### `throttle(func, wait, options)`

関数呼び出しを指定された時間間隔で最大1回実行されるように制限したい場合は、`throttle` を使用してください。イベントハンドラーや API 呼び出しの頻度を制限するのに便利です。

例えば、`wait` を 50ms にして `throttle` する場合を考えてみましょう。次のように 0〜80ms と 300〜320ms に呼び出しが続くと、0ms、50ms、110ms、300ms、350ms に関数が実行されます。

![待機時間 50ms で 0、20、40、60、80、300、320ms に呼び出すと、throttle は 0、50、110、300、350ms に実行されます。](/assets/compat-throttle-timing.svg){.light-only}
![待機時間 50ms で 0、20、40、60、80、300、320ms に呼び出すと、throttle は 0、50、110、300、350ms に実行されます。](/assets/compat-throttle-timing-dark.svg){.dark-only}

`leading` と `trailing` オプションで関数が実行されるタイミングを変えられます。どちらもデフォルトは `true` です。

`leading: false` では呼び出した瞬間には実行されず、50ms 待ってから最も新しい呼び出しで実行され、50ms、110ms、350ms に実行されます。0ms の呼び出しが来ると 50ms まで待ち、40ms の呼び出しで実行します。次の待ち時間は次の呼び出しである 60ms から始まるので、110ms に 80ms の呼び出しで実行します。300ms からの呼び出しも、350ms に 320ms の呼び出しで1回実行されます。

![待機時間 50ms で 0、20、40、60、80、300、320ms に呼び出すと、leading: false の throttle は 50、110、350ms に実行されます。](/assets/compat-throttle-leading-false.svg){.light-only}
![待機時間 50ms で 0、20、40、60、80、300、320ms に呼び出すと、leading: false の throttle は 50、110、350ms に実行されます。](/assets/compat-throttle-leading-false-dark.svg){.dark-only}

`trailing: false` では 呼び出した瞬間にだけ実行され、0ms、60ms、300ms に実行されます。0ms に実行した後は 50ms まで待ち、その間に来た 20ms と 40ms の呼び出しは捨てられます。待ち時間が終わった後に最初に来た新しい呼び出しが 60ms の呼び出しなので、このときすぐに実行されます。同じ理由で 80ms と 320ms の呼び出しは捨てられ、最後の呼び出しは実行されません。

![待機時間 50ms で 0、20、40、60、80、300、320ms に呼び出すと、trailing: false の throttle は 0、60、300ms に実行されます。](/assets/compat-throttle-trailing-false.svg){.light-only}
![待機時間 50ms で 0、20、40、60、80、300、320ms に呼び出すと、trailing: false の throttle は 0、60、300ms に実行されます。](/assets/compat-throttle-trailing-false-dark.svg){.dark-only}

コードでは、`throttle` で関数を包み、必要に応じてオプションに `leading` や `trailing` を渡します。下の例では、`throttledLog` は 1秒に最大1回実行されます。`throttledScroll` はスクロールイベントが来ると 100ms に最大1回すぐに実行され、最後には実行されません。

```typescript
import { throttle } from 'es-toolkit/compat';

// 基本的な使用法 - 1秒に最大1回実行
const throttledLog = throttle(() => {
  console.log('イベント発生!');
}, 1000);

// オプションを使用した例
const throttledScroll = throttle(handleScroll, 100, {
  leading: true, // 最初にすぐ実行
  trailing: false, // 最後に実行しない
});

window.addEventListener('scroll', throttledScroll);
```

スクロールイベントやリサイズイベントのように速く発生するイベントを処理する際、パフォーマンスのために必須です。

#### パラメータ

- `func` (`Function`): スロットリングする関数です。
- `wait` (`number`, オプション): ミリ秒単位の待機時間です。デフォルト値は `0` です。
- `options` (`ThrottleSettings`, オプション): スロットリングオプションです。
  - `leading` (`boolean`): 最初の呼び出しですぐに実行するかどうかです。デフォルト値は `true` です。
  - `trailing` (`boolean`): 最後の呼び出し後に実行するかどうかです。デフォルト値は `true` です。

#### 戻り値

(`DebouncedFunc`): スロットリングされた関数を返します。`cancel()` メソッドで待機中の実行をキャンセルできます。
