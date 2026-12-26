import { describe, expect, it } from 'vitest';
import { dedent } from '../../../packages/es-toolkit/src/string/dedent.ts';
import { createDocsFixture } from '../docs-fixture.mjs';

describe('translation-heading-structure', () => {
  it('accepts headings with the same levels and signatures', async () => {
    await using fixture = await createDocsFixture({
      'reference/math/sum.md': dedent`
        # sum

        ## Usage

        ### \`sum(nums)\`

        #### Parameters

      `,
      'ko/reference/math/sum.md': dedent`
        # sum

        ## 사용법

        ### \`sum(nums)\`

        #### 파라미터

      `,
    });

    expect(await fixture.lint('ko/reference/math/sum.md', 'translation-heading-structure')).toEqual([]);
  });

  it('reports the first heading whose level differs', async () => {
    await using fixture = await createDocsFixture({
      'reference/array/unzipWith.md': dedent`
        # unzipWith

        ## Usage

        ## Examples

        ## Reference

      `,
      'ja/reference/array/unzipWith.md': dedent`
        # unzipWith

        ## 使用法

        ### 例

        ### 参照

      `,
    });

    expect(await fixture.lint('ja/reference/array/unzipWith.md', 'translation-heading-structure'))
      .toMatchInlineSnapshot(`
      [
        "5: Expected level 2 like "## Examples" (English line 5), found level 3",
      ]
    `);
  });

  it('reports missing and extra headings', async () => {
    await using fixture = await createDocsFixture({
      'reference/math/sum.md': dedent`
        # sum

        ## Usage

        #### Returns

      `,
      'ko/reference/math/sum.md': dedent`
        # sum

        ## 사용법

      `,
      'ja/reference/math/sum.md': dedent`
        # sum

        ## 使用法

        #### 戻り値

        ### 基本的な使用法

      `,
    });

    expect(await fixture.lint('ko/reference/math/sum.md', 'translation-heading-structure')).toMatchInlineSnapshot(`
      [
        "3: Missing heading "#### Returns" (English line 5)",
      ]
    `);
    expect(await fixture.lint('ja/reference/math/sum.md', 'translation-heading-structure')).toMatchInlineSnapshot(`
      [
        "7: Heading not in the English page",
      ]
    `);
  });

  it('reports signature headings that differ from English', async () => {
    await using fixture = await createDocsFixture({
      'compat/reference/array/flatMapDepth.md': dedent`
        # flatMapDepth

        ## Usage

        ### \`flatMapDepth(collection, iteratee, depth)\`

      `,
      'zh_hans/compat/reference/array/flatMapDepth.md': dedent`
        # flatMapDepth

        ## 用法

        ### \`flatMapDepth(collection, iteratee?, depth?)\`

      `,
    });

    expect(await fixture.lint('zh_hans/compat/reference/array/flatMapDepth.md', 'translation-heading-structure'))
      .toMatchInlineSnapshot(`
      [
        "5: Signature heading must match English: \`flatMapDepth(collection, iteratee, depth)\`",
      ]
    `);
  });

  it('ignores headings inside code blocks', async () => {
    await using fixture = await createDocsFixture({
      'reference/math/sum.md': dedent`
        # sum

        \`\`\`sh
        # not a heading
        \`\`\`

      `,
      'ko/reference/math/sum.md': dedent`
        # sum

        \`\`\`sh
        # 헤딩이 아니에요
        \`\`\`

      `,
    });

    expect(await fixture.lint('ko/reference/math/sum.md', 'translation-heading-structure')).toEqual([]);
  });
});
