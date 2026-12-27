import { describe, expect, it } from 'vitest';
import { createImportTransformer } from './createImportTransformer.ts';
import type { KeptImport } from './types/KeptImport.ts';
import type { ReplaceImportsOptions } from './types/ReplaceImportsOptions.ts';

const OPTIONS: ReplaceImportsOptions = {
  sourcePattern: /^library(?:\/|$)/,
  isNamespace(source, name) {
    return source === 'library' && name === '*';
  },
  replace(_, name) {
    return name === 'missing' ? null : { path: `library/${name}`, imported: 'default' };
  },
  replaceModule(source) {
    return source === 'library/old' ? 'library/new' : null;
  },
};

describe('createImportTransformer', () => {
  it('should import each name from its replacement', () => {
    const transform = createImportTransformer(OPTIONS);

    expect(transform({ id: '/app/main.js', code: `import { a, b as c } from 'library';` })?.code).toBe(
      `import a from 'library/a'; import c from 'library/b';`
    );
    expect(transform({ id: '/app/main.js', code: `import * as library from 'library';\nlibrary.a();` })?.code).toBe(
      `import __esToolkit_a from 'library/a';\n__esToolkit_a();`
    );
  });

  it('should replace the path of a whole module', () => {
    const transform = createImportTransformer(OPTIONS);

    expect(transform({ id: '/app/main.js', code: `import a from 'library/old';` })?.code).toBe(
      `import a from 'library/new';`
    );
  });

  it('should pass the imports that stay to `onResult`', () => {
    const kept: KeptImport[] = [];
    const transform = createImportTransformer({
      ...OPTIONS,
      onResult(_, { keptImports }) {
        kept.push(...keptImports);
      },
    });

    expect(transform({ id: '/app/main.js', code: `import { missing } from 'library';\nimport 'other';` })).toBeNull();
    expect(kept).toEqual([{ source: 'library', name: 'missing', text: 'missing' }]);
  });

  it('should ignore the query of a module id', () => {
    const transform = createImportTransformer({ ...OPTIONS, include: { files: [/\.ts$/] } });

    expect(transform({ id: '/app/main.ts?v=123', code: `import { a } from 'library';` })?.code).toBe(
      `import a from 'library/a';`
    );
  });

  it('should prefer `exclude.files` over `include.files`', () => {
    const transform = createImportTransformer({
      ...OPTIONS,
      include: { files: [/main/] },
      exclude: { files: [/main/] },
    });

    expect(transform({ id: '/app/main.js', code: `import { a } from 'library';` })).toBeNull();
  });
});
