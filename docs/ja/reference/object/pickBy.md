# pickBy

条件関数を満たすプロパティのみを含む新しいオブジェクトを返します。

```typescript
const result = pickBy(obj, shouldPick);
```

## 使用法

### `pickBy(obj, shouldPick)`

条件関数を基にオブジェクトのプロパティを選択的に選択したい時に`pickBy`を使用してください。条件関数が`true`を返すプロパティのみが含まれた新しいオブジェクトを返します。

```typescript
import { pickBy } from 'es-toolkit/object';

// 文字列の値を持つプロパティのみを選択
const obj = { a: 1, b: 'select', c: 3, d: 'also select' };
const result = pickBy(obj, value => typeof value === 'string');
// resultは{ b: 'select', d: 'also select' }になります

// 偶数の値のみを選択
const numbers = { a: 1, b: 2, c: 3, d: 4 };
const evens = pickBy(numbers, value => value % 2 === 0);
// evensは{ b: 2, d: 4 }になります

// キーと値の両方を活用
const data = { user1: 25, user2: 17, admin1: 30, admin2: 28 };
const admins = pickBy(data, (value, key) => key.startsWith('admin') && value > 25);
// adminsは{ admin1: 30, admin2: 28 }になります
```

#### パラメータ

- `obj` (`T extends Record<string, any>`): プロパティをフィルタリングするオブジェクトです。
- `shouldPick` (`(value: T[keyof T], key: ObjectKeys<T>) => boolean`): プロパティを選択するかを決定する条件関数です。値とキーを受け取り、選択する場合は`true`、除外する場合は`false`を返します。数値キーは条件関数に文字列として渡されます([`ObjectKeys<T>`](/ja/types/reference/objects/ObjectKeys)を参照)。

#### 戻り値

条件関数を満たすプロパティのみを含む新しいオブジェクトを返します。`obj`にインデックスシグネチャがあるかどうかによって、戻り値の型が変わります。

- `obj`に**文字列または数値のインデックスシグネチャ**がある場合（例: `Record<string, number>`）: `T` を返します — このような型はもともとどのキーも存在しない可能性があるため、結果を元のオブジェクトが必要な場所にそのまま渡せます。
- それ以外の場合（例: `{ a: number; b: string }`）: `Partial<T>` を返します — 既知のプロパティのいずれかが除外されている可能性があるためです。
