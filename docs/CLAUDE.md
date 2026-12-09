# Documentation Guide

es-toolkit docs are written in 4 languages. All must be created together.

## Writing guide

The template, placeholder rules, and style guidance live in [`.github/CONTRIBUTING.md` § 5 Writing Documentation](../.github/CONTRIBUTING.md#5-writing-documentation). Read that section before creating or editing any reference doc.

For canonical examples, see [`sum`](./reference/math/sum.md) and [`toCamelCaseKeys`](./reference/object/toCamelCaseKeys.md).

## File locations

| Language | Path                                        |
| -------- | ------------------------------------------- |
| English  | `docs/reference/{category}/{fn}.md`         |
| Korean   | `docs/ko/reference/{category}/{fn}.md`      |
| Japanese | `docs/ja/reference/{category}/{fn}.md`      |
| Chinese  | `docs/zh_hans/reference/{category}/{fn}.md` |

## Translation table

Use these terms consistently across translations. [`.markdownlint/terms.mjs`](./.markdownlint/terms.mjs) holds the full list, including title suffixes, and `yarn lint:docs` checks it.

| English         | Korean (해요체) | Japanese   | zh_hans  |
| --------------- | --------------- | ---------- | -------- |
| Usage           | 사용법          | 使用法     | 用法     |
| Parameters      | 파라미터        | パラメータ | 参数     |
| Returns         | 반환 값         | 戻り値     | 返回值   |
| Throws          | 에러            | エラー     | 错误     |
| Examples        | 예시            | 例         | 示例     |
| Try It          | 사용해보기      | 使用例     | 试一试   |
| Reference       | 레퍼런스        | 参照       | 参考     |
| Properties      | 프로퍼티        | プロパティ | 属性     |
| Methods         | 메서드          | メソッド   | 方法     |
| Alias           | 별칭            | エイリアス | 别名     |
| Lazy evaluation | 지연 평가       | 遅延評価   | 惰性求值 |
| optional        | 선택            | オプション | 可选     |

## Checking translations

The English page is the source of truth. After editing a reference doc, run `yarn lint:docs`. It compares each translation's title, headings, code blocks, and Parameters/Returns/Throws items with the English page. `yarn lint:docs:fix` fixes terms, titles, and parameter types; fix the rest by hand.

## Korean style

Write Korean docs in polite conversational tone (해요체): "반환해요", "나눠요", "던져요".
