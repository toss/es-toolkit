# delay (Lodash 互換性)

::: warning `setTimeout`を使用してください

この `delay` 関数は `setTimeout` の単純なラッパーですが、追加の型検証と数値変換によりわずかなオーバーヘッドがあります。

代わりに、より高速で標準的な `setTimeout` を直接使用してください。

:::

指定された時間後に関数を実行するタイマーを設定します。

```typescript
const timerId = delay(func, wait, ...args);
```

## 使用法

### `delay(func, wait, ...args)`

関数の実行を特定の時間だけ遅延させたい場合は `delay` を使用してください。アニメーションのタイミング、ユーザーフィードバックの遅延、非同期操作のスケジューリングに便利です。

`delay` に実行する関数と待機するミリ秒を渡すと、その時間が経過した後に関数を実行します。3番目以降の引数は、関数を実行するときに引数としてそのまま渡されます。

```typescript
import { delay } from 'es-toolkit/compat';

// 1秒後に関数を実行します
delay(() => {
  console.log('1秒後に実行されました');
}, 1000);

// 2秒後に '山田太郎' と 30 を引数として渡して実行します
delay(
  (name, age) => {
    console.log(`こんにちは、${age}歳の${name}さん！`);
  },
  2000,
  '山田太郎',
  30
);
// 2秒後に 'こんにちは、30歳の山田太郎さん！' を出力します
```

`delay` は `setTimeout` と同じ順序で関数、待機時間、引数を受け取ります。そのため、名前を変えるだけで `setTimeout` を直接使えますし、引数を渡す代わりにアロー関数で包んでも構いません。

```typescript
import { delay } from 'es-toolkit/compat';

// delay を使用します
const timerId1 = delay(myFunction, 1000, 'arg1', 'arg2');

// setTimeout を直接使用します
const timerId2 = setTimeout(myFunction, 1000, 'arg1', 'arg2');

// アロー関数で包んで setTimeout に渡します
const timerId3 = setTimeout(() => myFunction('arg1', 'arg2'), 1000);
```

`delay` が返す値は `setTimeout` のタイマー ID と同じです。関数が実行される前にこの値を `clearTimeout` に渡すと、実行をキャンセルできます。

```typescript
import { delay } from 'es-toolkit/compat';

const timerId = delay(() => {
  console.log('自動保存されました');
}, 5000);

// 実行される前にタイマーをキャンセルします
clearTimeout(timerId);
// '自動保存されました' は出力されません
```

#### パラメータ

- `func` (`Function`): 遅延後に実行する関数です。
- `wait` (`number`): 遅延するミリ秒数です。
- `...args` (`Array<any>`): 関数実行時に渡す引数です。

#### 戻り値

(`number`): タイマーIDを返します。`clearTimeout()`でキャンセルできます。
