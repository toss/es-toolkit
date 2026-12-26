# upperFirst

将字符串的第一个字符转换为大写。

```typescript
const result = upperFirst(str);
```

## 用法

### `upperFirst(str)`

当您想将字符串的第一个字母大写而其余字母保持不变时,请使用 `upperFirst`。它在首字母大写句子开头或格式化名称时很有用。

```typescript
import { upperFirst } from 'es-toolkit/string';

// 将小写字符串的第一个字母大写
upperFirst('fred');
// 返回值: 'Fred'

// 如果第一个字母已经是大写,则保持不变
upperFirst('Fred');
// 返回值: 'Fred'

// 即使所有字母都是大写也保持不变
upperFirst('FRED');
// 返回值: 'FRED'
```

`upperFirst` 只转换整个字符串的第一个字符。因此,如下面的示例所示,即使是由多个单词组成的句子,从第二个单词开始仍保持小写。用于 camelCase 名称时,其余大写字母保持不变,只转换第一个字符,从而得到 PascalCase。

```typescript
import { upperFirst } from 'es-toolkit/string';

// 只将句子的第一个字母大写
upperFirst('hello world');
// 返回值: 'Hello world'

// 将 camelCase 转换为 PascalCase
upperFirst('firstName');
// 返回值: 'FirstName'
```

#### 参数

- `str` (`string`): 要将第一个字母大写的字符串。

#### 返回值

(`string`): 返回第一个字母转换为大写的字符串。
