import { describe, expect, it } from 'vitest';
import { createDocsFixture } from '../docs-fixture.mjs';

describe('translation-file-parity', () => {
  it('reports languages missing a translation of an English page', async () => {
    await using fixture = await createDocsFixture({
      'reference/math/sum.md': '# sum\n',
      'ko/reference/math/sum.md': '# sum\n',
    });

    expect(await fixture.lint('reference/math/sum.md', 'translation-file-parity')).toMatchInlineSnapshot(`
      [
        "1: Missing translation: ja/reference/math/sum.md",
        "1: Missing translation: zh_hans/reference/math/sum.md",
      ]
    `);
  });

  it('reports a translation without an English page', async () => {
    await using fixture = await createDocsFixture({
      'ja/compat/reference/array/chunk.md': '# chunk (Lodash 互換性)\n',
    });

    expect(await fixture.lint('ja/compat/reference/array/chunk.md', 'translation-file-parity')).toMatchInlineSnapshot(`
      [
        "1: No English page at compat/reference/array/chunk.md",
      ]
    `);
  });

  it('ignores pages outside the reference directories', async () => {
    await using fixture = await createDocsFixture({
      'intro.md': '# Introduction\n',
      'server/reference/sum.md': '# sum\n',
    });

    expect(await fixture.lint('intro.md', 'translation-file-parity')).toEqual([]);
    expect(await fixture.lint('server/reference/sum.md', 'translation-file-parity')).toEqual([]);
  });
});
