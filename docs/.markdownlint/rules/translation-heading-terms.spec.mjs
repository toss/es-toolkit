import { describe, expect, it } from 'vitest';
import { dedent } from '../../../packages/es-toolkit/src/string/dedent.ts';
import { createDocsFixture } from '../docs-fixture.mjs';

describe('translation-heading-terms', () => {
  it('replaces headings with the term from the table', async () => {
    await using fixture = await createDocsFixture({
      'reference/math/sum.md': dedent`
        # sum

        ## Usage

        ### \`sum(nums)\`

        #### Parameters

        #### Returns

      `,
      'ja/reference/math/sum.md': dedent`
        # sum

        ## 使い方

        ### \`sum(nums)\`

        #### パラメータ

        #### 返り値

      `,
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
      'reference/math/sum.md': dedent`
        # sum

        ## Usage

        ### Summing prices

      `,
      'zh_hans/reference/math/sum.md': dedent`
        # sum

        ## 用法

        ### 价格求和

      `,
    });

    expect(await fixture.lint('zh_hans/reference/math/sum.md', 'translation-heading-terms')).toEqual([]);
  });
});
