# upperCase

将字符串转换为所有字母都是大写且单词用空格分隔的格式。

```typescript
const result = upperCase(str);
```

## 用法

### `upperCase(str)`

当您想将字符串转换为大写表示法时,请使用 `upperCase`。它将每个单词转换为大写并用空格连接单词。可以处理各种表示法的字符串,如 camelCase、kebab-case、snake_case 等。

```typescript
import { upperCase } from 'es-toolkit/string';

// 将camelCase转换为大写表示法
upperCase('camelCase');
// 返回值: 'CAMEL CASE'

// 也可以转换已有空格的字符串
upperCase('some whitespace');
// 返回值: 'SOME WHITESPACE'

// 将kebab-case转换为大写表示法
upperCase('hyphen-text');
// 返回值: 'HYPHEN TEXT'

// 也可以处理连续大写字母的字符串
upperCase('HTTPSRequest');
// 返回值: 'HTTPS REQUEST'
```

当您想把混用多种表示法的名称列表统一成相同格式时很有用。下面的示例对以 snake_case、camelCase、kebab-case 书写的键应用 `upperCase`,将它们全部转换为以空格分隔的大写格式。

```typescript
import { upperCase } from 'es-toolkit/string';

// 将表示法不同的键转换为相同格式
const apiKeys = ['user_name', 'firstName', 'email-address', 'phoneNumber'];
const upperCaseKeys = apiKeys.map(key => upperCase(key));
console.log(upperCaseKeys);
// ['USER NAME', 'FIRST NAME', 'EMAIL ADDRESS', 'PHONE NUMBER']
```

#### 参数

- `str` (`string`): 要转换为大写表示法的字符串。

#### 返回值

(`string`): 返回每个单词都转换为大写并用空格分隔的字符串。
