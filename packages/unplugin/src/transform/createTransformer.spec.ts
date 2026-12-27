import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { createTransformer } from './createTransformer.ts';

const LODASH = `import { map } from 'lodash';`;
const BOTH = `import { chunk } from 'es-toolkit';\nimport { map } from 'lodash';`;
const ONLY_SUBPATH = `import { chunk } from 'es-toolkit/array/chunk';\nimport { map } from 'lodash';`;

describe('createTransformer', () => {
  it('should replace Lodash in dependencies, but leave es-toolkit imports there', () => {
    expect(createTransformer({})(BOTH, '/app/node_modules/recharts/index.js', { lodash: true })?.output?.code).toBe(
      `import { chunk } from 'es-toolkit';\nimport map from 'es-toolkit/compat/map';`
    );
  });

  it('should not touch Lodash and es-toolkit themselves', () => {
    const transformer = createTransformer({});

    expect(transformer(LODASH, '/app/node_modules/lodash/index.js', { lodash: true })).toBeNull();
    expect(transformer(LODASH, '/app/node_modules/lodash-es/index.js', { lodash: true })).toBeNull();
    expect(transformer(LODASH, '/app/node_modules/lodash.merge/index.js', { lodash: true })).toBeNull();
    expect(transformer(LODASH, '/app/node_modules/es-toolkit/dist/index.js', { lodash: true })).toBeNull();
    expect(
      transformer(LODASH, '/app/node_modules/.pnpm/lodash@4/node_modules/lodash/a.js', { lodash: true })
    ).toBeNull();
    expect(transformer(LODASH, '/app/node_modules/lodash-tools/index.js', { lodash: true })?.output?.code).toBe(
      `import map from 'es-toolkit/compat/map';`
    );
  });

  it('should only rewrite es-toolkit imports when Lodash is turned off, as in the dev server of Vite', () => {
    expect(createTransformer({})(BOTH, '/app/main.js', { lodash: false })?.output?.code).toBe(
      `import { chunk } from 'es-toolkit/array/chunk';\nimport { map } from 'lodash';`
    );
  });

  it('should ignore the query of a module id', () => {
    expect(createTransformer({})(LODASH, '/app/main.ts?v=123', { lodash: true })?.output?.code).toBe(
      `import map from 'es-toolkit/compat/map';`
    );
  });

  it('should apply `include` and `exclude` only to Lodash', () => {
    expect(createTransformer({ exclude: /main/ })(BOTH, '/app/main.js', { lodash: true })?.output?.code).toBe(
      ONLY_SUBPATH
    );
    expect(createTransformer({ include: /other/ })(BOTH, '/app/main.js', { lodash: true })?.output?.code).toBe(
      ONLY_SUBPATH
    );
    expect(createTransformer({ include: /main/ })(BOTH, '/app/main.js', { lodash: true })?.output?.code).not.toContain(
      `'lodash'`
    );
  });

  it('should prefer `exclude` over `include`', () => {
    expect(
      createTransformer({ include: /main/, exclude: /main/ })(BOTH, '/app/main.js', { lodash: true })?.output?.code
    ).toBe(ONLY_SUBPATH);
  });

  it('should take globs, from the current directory if they are relative', () => {
    const file = path.join(process.cwd(), 'src/main.js');

    expect(createTransformer({ exclude: 'src/**' })(BOTH, file, { lodash: true })?.output?.code).toBe(ONLY_SUBPATH);
    expect(createTransformer({ exclude: ['./src/*.js'] })(BOTH, file, { lodash: true })?.output?.code).toBe(
      ONLY_SUBPATH
    );
    expect(createTransformer({ exclude: '**/main.js' })(BOTH, file, { lodash: true })?.output?.code).toBe(ONLY_SUBPATH);
    expect(createTransformer({ exclude: file })(BOTH, file, { lodash: true })?.output?.code).toBe(ONLY_SUBPATH);
    expect(createTransformer({ exclude: 'main.js' })(BOTH, file, { lodash: true })?.output?.code).toBe(
      `import { chunk } from 'es-toolkit/array/chunk';\nimport map from 'es-toolkit/compat/map';`
    );
    expect(
      createTransformer({ exclude: '**/node_modules/recharts/**' })(LODASH, '/a/node_modules/recharts/x.js', {
        lodash: true,
      })?.output?.code
    ).toBeUndefined();
  });

  it('should give the same answer every time for a RegExp with the `g` flag', () => {
    const transformer = createTransformer({ exclude: /main/g });

    expect(transformer(LODASH, '/app/main.js', { lodash: true })?.output).toBeNull();
    expect(transformer(LODASH, '/app/main.js', { lodash: true })?.output).toBeNull();
  });
});
