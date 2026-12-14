import { describe, expect, it } from 'vitest';
import { createDocsFixture } from '../docs-fixture.mjs';

describe('translation-title', () => {
  it('uses the English function name', async () => {
    await using fixture = await createDocsFixture({
      'reference/object/toPascalCaseKeys.md': '# toPascalCaseKeys\n',
      'ja/reference/object/toPascalCaseKeys.md': '# toCamelCaseKeys\n',
    });

    expect(await fixture.lint('ja/reference/object/toPascalCaseKeys.md', 'translation-title')).toMatchInlineSnapshot(`
      [
        "1: Expected title "toPascalCaseKeys" (fixable)",
      ]
    `);
    expect(await fixture.fix('ja/reference/object/toPascalCaseKeys.md', 'translation-title')).toMatchInlineSnapshot(`
      "# toPascalCaseKeys
      "
    `);
  });

  it('uses the translated suffix', async () => {
    await using fixture = await createDocsFixture({
      'compat/reference/array/castArray.md': '# castArray (Lodash Compatibility)\n',
      'zh_hans/compat/reference/array/castArray.md': '# castArray(Lodash 兼容性)\n',
      'reference/map/every.md': '# every (for `Map`s)\n',
      'ko/reference/map/every.md': '# every (`Map`)\n',
    });

    expect(await fixture.fix('zh_hans/compat/reference/array/castArray.md', 'translation-title'))
      .toMatchInlineSnapshot(`
      "# castArray (Lodash 兼容性)
      "
    `);
    expect(await fixture.lint('ko/reference/map/every.md', 'translation-title')).toEqual([]);
  });
});
