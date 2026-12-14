# upperFirst

文字列の最初の文字を大文字に変換します。

```typescript
const result = upperFirst(str);
```

## 使用法

### `upperFirst(str)`

文字列の最初の文字だけを大文字にし、残りの文字をそのまま維持したい場合は`upperFirst`を使用してください。文章の始まりを大文字にしたり、名前を整理したりする際に便利です。

```typescript
import { upperFirst } from 'es-toolkit/string';

// 小文字で始まる文字列の最初の文字を大文字にする
upperFirst('fred');
// 戻り値: 'Fred'

// すでに最初の文字が大文字の場合はそのまま維持
upperFirst('Fred');
// 戻り値: 'Fred'

// すべての文字が大文字の場合もそのまま維持
upperFirst('FRED');
// 戻り値: 'FRED'
```

`upperFirst`は文字列全体のうち最初の1文字だけを変換します。そのため、以下の例のように複数の単語からなる文章でも、2番目以降の単語は小文字のまま残ります。camelCaseの名前に使うと、残りの大文字はそのままで最初の文字だけが変わり、PascalCaseになります。

```typescript
import { upperFirst } from 'es-toolkit/string';

// 文章の最初の文字だけを大文字に変換
upperFirst('hello world');
// 戻り値: 'Hello world'

// camelCaseをPascalCaseに変換
upperFirst('firstName');
// 戻り値: 'FirstName'
```

#### パラメータ

- `str` (`string`): 最初の文字を大文字にする文字列です。

#### 戻り値

(`string`): 最初の文字が大文字に変換された文字列を返します。
