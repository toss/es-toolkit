import { describe, expect, it } from 'vitest';
import { rewrite, transform } from './utils/rewrite.ts';

describe('named imports from es-toolkit', () => {
  it('moves each function of the root to its subpath', () => {
    expect(rewrite(`import { chunk, debounce as d } from 'es-toolkit';`)).toBe(
      `import { chunk } from 'es-toolkit/array/chunk'; import { debounce as d } from 'es-toolkit/function/debounce';`
    );
  });

  it('moves each function of a category', () => {
    expect(rewrite(`import { sum } from 'es-toolkit/math';`)).toBe(`import { sum } from 'es-toolkit/math/sum';`);
  });

  it('picks the category that the entry point exports the function from', () => {
    expect(rewrite(`import { sum } from 'es-toolkit';`)).toBe(`import { sum } from 'es-toolkit/math/sum';`);
    expect(rewrite(`import { sum } from 'es-toolkit/bigint';`)).toBe(`import { sum } from 'es-toolkit/bigint/sum';`);
    expect(rewrite(`import { countBy } from 'es-toolkit';`)).toBe(
      `import { countBy } from 'es-toolkit/array/countBy';`
    );
    expect(rewrite(`import { countBy } from 'es-toolkit/map';`)).toBe(
      `import { countBy } from 'es-toolkit/map/countBy';`
    );
  });

  it('finds functions in a file with another name', () => {
    expect(rewrite(`import { Mutex } from 'es-toolkit';`)).toBe(`import { Mutex } from 'es-toolkit/promise/mutex';`);
    expect(rewrite(`import { isJSONArray } from 'es-toolkit';`)).toBe(
      `import { isJSONArray } from 'es-toolkit/predicate/isJSONValue';`
    );
  });

  it('renames aliases', () => {
    expect(rewrite(`import { assert } from 'es-toolkit';`)).toBe(
      `import { invariant as assert } from 'es-toolkit/util/invariant';`
    );
    expect(rewrite(`import { assert as check } from 'es-toolkit/util';`)).toBe(
      `import { invariant as check } from 'es-toolkit/util/invariant';`
    );
  });

  it('uses the default export of es-toolkit/compat subpaths', () => {
    expect(rewrite(`import { isEqual } from 'es-toolkit/compat';`)).toBe(
      `import isEqual from 'es-toolkit/compat/isEqual';`
    );
  });

  it('leaves names that it does not know', () => {
    const { output, keptLodash } = transform(`import { chunk, nope } from 'es-toolkit';\nnope();`);

    expect(output?.code).toBe(
      `import { chunk } from 'es-toolkit/array/chunk'; import { nope } from 'es-toolkit';\nnope();`
    );
    expect(keptLodash).toEqual([]);
  });
});

describe('namespace and default imports', () => {
  it('rewrites a namespace when every use is a known member', () => {
    expect(rewrite(`import * as et from 'es-toolkit';\net.chunk([], 1); et.assert(1);`)).toBe(
      `import { chunk as __esToolkit_chunk } from 'es-toolkit/array/chunk'; import { invariant as __esToolkit_assert } from 'es-toolkit/util/invariant';\n` +
        `__esToolkit_chunk([], 1); __esToolkit_assert(1);`
    );
  });

  it('rewrites the default object of es-toolkit/compat', () => {
    expect(rewrite(`import _ from 'es-toolkit/compat';\n_.map([]); _.partial(f, _, 1);`)).toBe(
      `import __esToolkit_map from 'es-toolkit/compat/map'; import __esToolkit_partial from 'es-toolkit/compat/partial';\n` +
        `__esToolkit_map([]); __esToolkit_partial(f, __esToolkit_partial.placeholder, 1);`
    );
  });

  it('keeps the import in every other case', () => {
    expect(transform(`import * as et from 'es-toolkit';\nfn(et);`).output).toBeNull();
    expect(transform(`import * as et from 'es-toolkit';\net.nope();`).output).toBeNull();
    expect(transform(`import _ from 'es-toolkit/compat';\nfn(_);`).output).toBeNull();
    expect(transform(`import _ from 'es-toolkit/compat';\n_([1]);`).output).toBeNull();
    expect(transform(`import * as c from 'es-toolkit/compat';\nc.partial(f, c, 1);`).output).toBeNull();
    expect(transform(`import et from 'es-toolkit';\net.chunk();`).output).toBeNull();
    expect(transform(`import _ from 'es-toolkit/compat';\n_.chain([1]);`).keptLodash).toEqual([]);
  });
});

describe('require', () => {
  it('requires each function on its own', () => {
    expect(rewrite(`const { chunk } = require('es-toolkit');`)).toBe(
      `const { chunk } = require('es-toolkit/array/chunk');`
    );
    expect(rewrite(`const { assert: check, sum } = require('es-toolkit');`)).toBe(
      `const { invariant: check } = require('es-toolkit/util/invariant'), { sum } = require('es-toolkit/math/sum');`
    );
    expect(rewrite(`const { isEqual } = require('es-toolkit/compat');`)).toBe(
      `const isEqual = require('es-toolkit/compat/isEqual');`
    );
  });

  it('rewrites a variable that holds the library', () => {
    expect(rewrite(`const et = require('es-toolkit');\net.chunk([], 1);`)).toBe(
      `const { chunk: __esToolkit_chunk } = require('es-toolkit/array/chunk');\n__esToolkit_chunk([], 1);`
    );
    expect(transform(`const et = require('es-toolkit');\nfn(et);`).output).toBeNull();
  });

  it('rewrites a member of the call', () => {
    expect(rewrite(`const chunk = require('es-toolkit').chunk;`)).toBe(
      `const chunk = require('es-toolkit/array/chunk').chunk;`
    );
    expect(transform(`module.exports = require('es-toolkit/compat').default;`).output).toBeNull();
  });
});

describe('re-exports', () => {
  it('moves each function to its subpath', () => {
    expect(rewrite(`export { chunk } from 'es-toolkit';`)).toBe(`export { chunk } from 'es-toolkit/array/chunk';`);
    expect(rewrite(`export { chunk as split, assert } from 'es-toolkit';`)).toBe(
      `export { chunk as split } from 'es-toolkit/array/chunk'; export { invariant as assert } from 'es-toolkit/util/invariant';`
    );
    expect(rewrite(`export { isEqual } from 'es-toolkit/compat';`)).toBe(
      `export { default as isEqual } from 'es-toolkit/compat/isEqual';`
    );
  });
});

describe('types', () => {
  const id = '/app/main.ts';

  it('leaves type specifiers at the original path', () => {
    expect(rewrite(`import { chunk, type DebouncedFunction } from 'es-toolkit';`, { id })).toBe(
      `import { chunk } from 'es-toolkit/array/chunk'; import type { DebouncedFunction } from 'es-toolkit';`
    );
    expect(rewrite(`export { chunk, type DebouncedFunction as D } from 'es-toolkit';`, { id })).toBe(
      `export { chunk } from 'es-toolkit/array/chunk'; export type { DebouncedFunction as D } from 'es-toolkit';`
    );
  });

  it('leaves types that are imported without `type`', () => {
    expect(
      rewrite(`import { chunk, DebouncedFunction } from 'es-toolkit';\nlet f: DebouncedFunction<any>;`, { id })
    ).toBe(
      `import { chunk } from 'es-toolkit/array/chunk'; import type { DebouncedFunction } from 'es-toolkit';\nlet f: DebouncedFunction<any>;`
    );
  });

  it('does not touch imports of types only', () => {
    expect(transform(`import type { DebouncedFunction } from 'es-toolkit';`, { id }).output).toBeNull();
    expect(transform(`import { type DebouncedFunction } from 'es-toolkit';`, { id }).output).toBeNull();
  });
});

describe('imports that stay', () => {
  it('keeps `export *` and dynamic imports', () => {
    expect(transform(`export * from 'es-toolkit';`).output).toBeNull();
    expect(transform(`await import('es-toolkit');`).output).toBeNull();
  });

  it('keeps entry points without subpaths, and imports that are subpaths already', () => {
    expect(transform(`import { map } from 'es-toolkit/fp';`).output).toBeNull();
    expect(transform(`import { exec } from 'es-toolkit/server';`).output).toBeNull();
    expect(transform(`import { parse } from 'es-toolkit/query-string';`).output).toBeNull();
    expect(transform(`import { a } from 'es-toolkit/types';`).output).toBeNull();
    expect(transform(`import { chunk } from 'es-toolkit/array/chunk';`).output).toBeNull();
    expect(transform(`import chunk from 'es-toolkit/compat/chunk';`).output).toBeNull();
  });
});

describe('subpathImports: false', () => {
  it('only replaces Lodash', () => {
    expect(
      rewrite(`import { chunk } from 'es-toolkit';\nimport { map } from 'lodash';`, { subpathImports: false })
    ).toBe(`import { chunk } from 'es-toolkit';\nimport map from 'es-toolkit/compat/map';`);
  });
});

describe('lodash: false', () => {
  it('only rewrites es-toolkit imports', () => {
    const { output, keptLodash } = transform(
      `import { chunk } from 'es-toolkit';\nimport { map, chain } from 'lodash';\nimport get from 'lodash/get';`,
      { lodash: false }
    );

    expect(output?.code).toBe(
      `import { chunk } from 'es-toolkit/array/chunk';\nimport { map, chain } from 'lodash';\nimport get from 'lodash/get';`
    );
    expect(keptLodash).toEqual([]);
  });
});
