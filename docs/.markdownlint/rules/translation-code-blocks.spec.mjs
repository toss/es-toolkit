import { describe, expect, it } from 'vitest';
import { dedent } from '../../../packages/es-toolkit/src/string/dedent.ts';
import { createDocsFixture } from '../docs-fixture.mjs';

describe('translation-code-blocks', () => {
  it('ignores comments, string contents, and whitespace', async () => {
    await using fixture = await createDocsFixture({
      'reference/predicate/isBoolean.md': dedent`
        # isBoolean

        \`\`\`typescript
        // Narrows the type
        console.log(value ? "It's true" : \`API call \${ok}\`); /* done */
        const pattern = /["']/g;
        \`\`\`

      `,
      'ko/reference/predicate/isBoolean.md': [
        '# isBoolean',
        '',
        '```typescript',
        '// 타입을 좁혀요',
        "console.log(value  ?  '참이에요' : `API 호출 ${ok}`); /* 끝 */",
        'const pattern = /["\']/g;',
        '```',
        '',
      ].join('\n'),
    });

    expect(await fixture.lint('ko/reference/predicate/isBoolean.md', 'translation-code-blocks')).toEqual([]);
  });

  it('reports code that differs outside comments and strings', async () => {
    await using fixture = await createDocsFixture({
      'reference/predicate/isRegExp.md': dedent`
        # isRegExp

        \`\`\`typescript
        const spam = [/(ad|promo)/];
        \`\`\`

      `,
      'ja/reference/predicate/isRegExp.md': dedent`
        # isRegExp

        \`\`\`typescript
        const spam = [/(広告|宣伝)/];
        \`\`\`

      `,
    });

    expect(await fixture.lint('ja/reference/predicate/isRegExp.md', 'translation-code-blocks')).toMatchInlineSnapshot(`
      [
        "3: Code differs from English line 3 outside comments and strings",
      ]
    `);
  });

  it('reports different info strings and block counts', async () => {
    await using fixture = await createDocsFixture({
      'reference/math/sum.md': dedent`
        # sum

        \`\`\`typescript
        sum([]);
        \`\`\`

        \`\`\`typescript
        sum([1]);
        \`\`\`

      `,
      'ko/reference/math/sum.md': dedent`
        # sum

        \`\`\`ts
        sum([]);
        \`\`\`

      `,
    });

    expect(await fixture.lint('ko/reference/math/sum.md', 'translation-code-blocks')).toMatchInlineSnapshot(`
      [
        "3: Expected info string "typescript" (English line 3)",
        "3: Missing code block (English line 7)",
      ]
    `);
  });
});
