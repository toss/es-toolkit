import { describe, expect, it } from 'vitest';
import { createDocsFixture } from '../docs-fixture.mjs';

describe('translation-parameters', () => {
  it('fixes the optional term, separators, types, and indentation', async () => {
    await using fixture = await createDocsFixture({
      'reference/array/filterAsync.md': [
        '# filterAsync',
        '',
        '#### Parameters',
        '',
        '- `array` (`readonly T[]`): The array to filter.',
        '- `options` (`FilterAsyncOptions`, optional): Options.',
        '  - `concurrency` (`number`, optional): The maximum number of concurrent operations.',
        '',
        '#### Returns',
        '',
        '(`Promise<T[]>`): A promise of the filtered array.',
        '',
      ].join('\n'),
      'ja/reference/array/filterAsync.md': [
        '# filterAsync',
        '',
        '#### パラメータ',
        '',
        '- `array` (`T[]`)：フィルタリングする配列です。',
        '- `options` (`FilterAsyncOptions`、任意): オプションです。',
        '    - `concurrency` (`number`,オプショナル): 同時に実行できる最大数です。',
        '',
        '#### 戻り値',
        '',
        '(`Promise<T[]>`)：フィルタリングされた配列の Promise です。',
        '',
      ].join('\n'),
    });

    expect(await fixture.lint('ja/reference/array/filterAsync.md', 'translation-parameters')).toMatchInlineSnapshot(`
      [
        "5: Expected "- \`array\` (\`readonly T[]\`):" like English line 5 (fixable)",
        "6: Expected "- \`options\` (\`FilterAsyncOptions\`, オプション):" like English line 6 (fixable)",
        "7: Expected "  - \`concurrency\` (\`number\`, オプション):" like English line 7 (fixable)",
        "11: Expected "(\`Promise<T[]>\`):" like English line 11 (fixable)",
      ]
    `);
    expect(await fixture.fix('ja/reference/array/filterAsync.md', 'translation-parameters')).toMatchInlineSnapshot(`
      "# filterAsync

      #### パラメータ

      - \`array\` (\`readonly T[]\`): フィルタリングする配列です。
      - \`options\` (\`FilterAsyncOptions\`, オプション): オプションです。
        - \`concurrency\` (\`number\`, オプション): 同時に実行できる最大数です。

      #### 戻り値

      (\`Promise<T[]>\`): フィルタリングされた配列の Promise です。
      "
    `);
  });

  it('accepts items whose name and type match', async () => {
    await using fixture = await createDocsFixture({
      'reference/array/forEachRight.md': [
        '# forEachRight',
        '',
        '#### Parameters',
        '',
        '- `callback` (`(value: T, index: number) => void`): The function to run.',
        '  - `value`: The current element.',
        '',
        '#### Throws',
        '',
        'Throws an error if `callback` is not a function.',
        '',
      ].join('\n'),
      'ko/reference/array/forEachRight.md': [
        '# forEachRight',
        '',
        '#### 파라미터',
        '',
        '- `callback` (`(value: T, index: number) => void`): 실행할 함수예요.',
        '  - `value`: 현재 요소예요.',
        '',
        '#### 에러',
        '',
        '`callback`이 함수가 아니면 에러를 던져요.',
        '',
      ].join('\n'),
    });

    expect(await fixture.lint('ko/reference/array/forEachRight.md', 'translation-parameters')).toEqual([]);
  });

  it('reports a different number of items without fixing them', async () => {
    await using fixture = await createDocsFixture({
      'reference/array/windowed.md': '# windowed\n\n#### Throws\n\nThrows an error if `size` is not positive.\n',
      'zh_hans/reference/array/windowed.md': '# windowed\n\n#### 错误\n\n- 如果 `size` 不是正数，则抛出错误。\n',
    });

    expect(await fixture.lint('zh_hans/reference/array/windowed.md', 'translation-parameters')).toMatchInlineSnapshot(`
      [
        "3: Expected 0 items like English line 3, found 1",
      ]
    `);
  });
});
