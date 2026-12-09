import { describe, expect, it } from 'vitest';
import { createDocsFixture } from '../docs-fixture.mjs';

describe('translation-heading-terms', () => {
  it('replaces headings with the term from the table', async () => {
    await using fixture = await createDocsFixture({
      'reference/math/sum.md': '# sum\n\n## Usage\n\n### `sum(nums)`\n\n#### Parameters\n\n#### Returns\n',
      'ja/reference/math/sum.md': '# sum\n\n## 使い方\n\n### `sum(nums)`\n\n#### パラメータ\n\n#### 返り値\n',
    });

    expect(await fixture.lint('ja/reference/math/sum.md', 'translation-heading-terms')).toMatchInlineSnapshot(`
      [
        "3: Expected "使用法" for "Usage" (fixable)",
        "9: Expected "戻り値" for "Returns" (fixable)",
      ]
    `);
    expect(await fixture.fix('ja/reference/math/sum.md', 'translation-heading-terms')).toMatchInlineSnapshot(`
      "# sum

      ## 使用法

      ### \`sum(nums)\`

      #### パラメータ

      #### 戻り値
      "
    `);
  });

  it('ignores headings that are not in the table', async () => {
    await using fixture = await createDocsFixture({
      'reference/math/sum.md': '# sum\n\n## Usage\n\n### Summing prices\n',
      'zh_hans/reference/math/sum.md': '# sum\n\n## 用法\n\n### 价格求和\n',
    });

    expect(await fixture.lint('zh_hans/reference/math/sum.md', 'translation-heading-terms')).toEqual([]);
  });
});
