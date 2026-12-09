import { describe, expect, it } from 'vitest';
import { createDocsFixture } from '../docs-fixture.mjs';

describe('translation-heading-structure', () => {
  it('accepts headings with the same levels and signatures', async () => {
    await using fixture = await createDocsFixture({
      'reference/math/sum.md': '# sum\n\n## Usage\n\n### `sum(nums)`\n\n#### Parameters\n',
      'ko/reference/math/sum.md': '# sum\n\n## 사용법\n\n### `sum(nums)`\n\n#### 파라미터\n',
    });

    expect(await fixture.lint('ko/reference/math/sum.md', 'translation-heading-structure')).toEqual([]);
  });

  it('reports the first heading whose level differs', async () => {
    await using fixture = await createDocsFixture({
      'reference/array/unzipWith.md': '# unzipWith\n\n## Usage\n\n## Examples\n\n## Reference\n',
      'ja/reference/array/unzipWith.md': '# unzipWith\n\n## 使用法\n\n### 例\n\n### 参照\n',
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
      'reference/math/sum.md': '# sum\n\n## Usage\n\n#### Returns\n',
      'ko/reference/math/sum.md': '# sum\n\n## 사용법\n',
      'ja/reference/math/sum.md': '# sum\n\n## 使用法\n\n#### 戻り値\n\n### 基本的な使用法\n',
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
      'compat/reference/array/flatMapDepth.md':
        '# flatMapDepth\n\n## Usage\n\n### `flatMapDepth(collection, iteratee, depth)`\n',
      'zh_hans/compat/reference/array/flatMapDepth.md':
        '# flatMapDepth\n\n## 用法\n\n### `flatMapDepth(collection, iteratee?, depth?)`\n',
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
      'reference/math/sum.md': '# sum\n\n```sh\n# not a heading\n```\n',
      'ko/reference/math/sum.md': '# sum\n\n```sh\n# 헤딩이 아니에요\n```\n',
    });

    expect(await fixture.lint('ko/reference/math/sum.md', 'translation-heading-structure')).toEqual([]);
  });
});
