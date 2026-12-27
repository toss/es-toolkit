import { describe, expect, it } from 'vitest';
import { createSubpathTransformer } from './createSubpathTransformer.ts';

describe('createSubpathTransformer', () => {
  describe('named imports from es-toolkit', () => {
    it('should move each function of the root to its subpath', () => {
      const transform = createSubpathTransformer();

      expect(transform({ id: '/app/main.js', code: `import { chunk, debounce as d } from 'es-toolkit';` })?.code).toBe(
        `import { chunk } from 'es-toolkit/array/chunk'; import { debounce as d } from 'es-toolkit/function/debounce';`
      );
    });

    it('should move each function of a category', () => {
      const transform = createSubpathTransformer();

      expect(transform({ id: '/app/main.js', code: `import { sum } from 'es-toolkit/math';` })?.code).toBe(
        `import { sum } from 'es-toolkit/math/sum';`
      );
    });

    it('should pick the category that the entry point exports the function from', () => {
      const transform = createSubpathTransformer();

      expect(transform({ id: '/app/main.js', code: `import { sum } from 'es-toolkit';` })?.code).toBe(
        `import { sum } from 'es-toolkit/math/sum';`
      );
      expect(transform({ id: '/app/main.js', code: `import { sum } from 'es-toolkit/bigint';` })?.code).toBe(
        `import { sum } from 'es-toolkit/bigint/sum';`
      );
      expect(transform({ id: '/app/main.js', code: `import { countBy } from 'es-toolkit';` })?.code).toBe(
        `import { countBy } from 'es-toolkit/array/countBy';`
      );
      expect(transform({ id: '/app/main.js', code: `import { countBy } from 'es-toolkit/map';` })?.code).toBe(
        `import { countBy } from 'es-toolkit/map/countBy';`
      );
    });

    it('should find functions in a file with another name', () => {
      const transform = createSubpathTransformer();

      expect(transform({ id: '/app/main.js', code: `import { Mutex } from 'es-toolkit';` })?.code).toBe(
        `import { Mutex } from 'es-toolkit/promise/mutex';`
      );
      expect(transform({ id: '/app/main.js', code: `import { isJSONArray } from 'es-toolkit';` })?.code).toBe(
        `import { isJSONArray } from 'es-toolkit/predicate/isJSONValue';`
      );
    });

    it('should rename aliases', () => {
      const transform = createSubpathTransformer();

      expect(transform({ id: '/app/main.js', code: `import { assert } from 'es-toolkit';` })?.code).toBe(
        `import { invariant as assert } from 'es-toolkit/util/invariant';`
      );
      expect(transform({ id: '/app/main.js', code: `import { assert as check } from 'es-toolkit/util';` })?.code).toBe(
        `import { invariant as check } from 'es-toolkit/util/invariant';`
      );
    });

    it('should use the default export of es-toolkit/compat subpaths', () => {
      const transform = createSubpathTransformer();

      expect(transform({ id: '/app/main.js', code: `import { isEqual } from 'es-toolkit/compat';` })?.code).toBe(
        `import isEqual from 'es-toolkit/compat/isEqual';`
      );
    });

    it('should leave names that it does not know', () => {
      const transform = createSubpathTransformer();

      const output = transform({ id: '/app/main.js', code: `import { chunk, nope } from 'es-toolkit';\nnope();` });

      expect(output?.code).toBe(
        `import { chunk } from 'es-toolkit/array/chunk'; import { nope } from 'es-toolkit';\nnope();`
      );
    });
  });

  describe('namespace and default imports', () => {
    it('should rewrite a namespace when every use is a known member', () => {
      const transform = createSubpathTransformer();

      expect(
        transform({ id: '/app/main.js', code: `import * as et from 'es-toolkit';\net.chunk([], 1); et.assert(1);` })
          ?.code
      ).toBe(
        `import { chunk as __esToolkit_chunk } from 'es-toolkit/array/chunk'; import { invariant as __esToolkit_assert } from 'es-toolkit/util/invariant';\n` +
          `__esToolkit_chunk([], 1); __esToolkit_assert(1);`
      );
    });

    it('should rewrite the default object of es-toolkit/compat', () => {
      const transform = createSubpathTransformer();

      expect(
        transform({ id: '/app/main.js', code: `import _ from 'es-toolkit/compat';\n_.map([]); _.partial(f, _, 1);` })
          ?.code
      ).toBe(
        `import __esToolkit_map from 'es-toolkit/compat/map'; import __esToolkit_partial from 'es-toolkit/compat/partial';\n` +
          `__esToolkit_map([]); __esToolkit_partial(f, __esToolkit_partial.placeholder, 1);`
      );
    });

    it('should keep the import in every other case', () => {
      const transform = createSubpathTransformer();

      expect(transform({ id: '/app/main.js', code: `import * as et from 'es-toolkit';\nfn(et);` })).toBeNull();
      expect(transform({ id: '/app/main.js', code: `import * as et from 'es-toolkit';\net.nope();` })).toBeNull();
      expect(transform({ id: '/app/main.js', code: `import _ from 'es-toolkit/compat';\nfn(_);` })).toBeNull();
      expect(transform({ id: '/app/main.js', code: `import _ from 'es-toolkit/compat';\n_([1]);` })).toBeNull();
      expect(
        transform({ id: '/app/main.js', code: `import * as c from 'es-toolkit/compat';\nc.partial(f, c, 1);` })
      ).toBeNull();
      expect(transform({ id: '/app/main.js', code: `import et from 'es-toolkit';\net.chunk();` })).toBeNull();
      expect(transform({ id: '/app/main.js', code: `import _ from 'es-toolkit/compat';\n_.chain([1]);` })).toBeNull();
    });
  });

  describe('require', () => {
    it('should require each function on its own', () => {
      const transform = createSubpathTransformer();

      expect(transform({ id: '/app/main.js', code: `const { chunk } = require('es-toolkit');` })?.code).toBe(
        `const { chunk } = require('es-toolkit/array/chunk');`
      );
      expect(
        transform({ id: '/app/main.js', code: `const { assert: check, sum } = require('es-toolkit');` })?.code
      ).toBe(
        `const { invariant: check } = require('es-toolkit/util/invariant'), { sum } = require('es-toolkit/math/sum');`
      );
      expect(transform({ id: '/app/main.js', code: `const { isEqual } = require('es-toolkit/compat');` })?.code).toBe(
        `const isEqual = require('es-toolkit/compat/isEqual');`
      );
    });

    it('should rewrite a variable that holds the library', () => {
      const transform = createSubpathTransformer();

      expect(transform({ id: '/app/main.js', code: `const et = require('es-toolkit');\net.chunk([], 1);` })?.code).toBe(
        `const { chunk: __esToolkit_chunk } = require('es-toolkit/array/chunk');\n__esToolkit_chunk([], 1);`
      );
      expect(transform({ id: '/app/main.js', code: `const et = require('es-toolkit');\nfn(et);` })).toBeNull();
    });

    it('should rewrite a member of the call', () => {
      const transform = createSubpathTransformer();

      expect(transform({ id: '/app/main.js', code: `const chunk = require('es-toolkit').chunk;` })?.code).toBe(
        `const chunk = require('es-toolkit/array/chunk').chunk;`
      );
      expect(
        transform({ id: '/app/main.js', code: `module.exports = require('es-toolkit/compat').default;` })
      ).toBeNull();
    });
  });

  describe('re-exports', () => {
    it('should move each function to its subpath', () => {
      const transform = createSubpathTransformer();

      expect(transform({ id: '/app/main.js', code: `export { chunk } from 'es-toolkit';` })?.code).toBe(
        `export { chunk } from 'es-toolkit/array/chunk';`
      );
      expect(
        transform({ id: '/app/main.js', code: `export { chunk as split, assert } from 'es-toolkit';` })?.code
      ).toBe(
        `export { chunk as split } from 'es-toolkit/array/chunk'; export { invariant as assert } from 'es-toolkit/util/invariant';`
      );
      expect(transform({ id: '/app/main.js', code: `export { isEqual } from 'es-toolkit/compat';` })?.code).toBe(
        `export { default as isEqual } from 'es-toolkit/compat/isEqual';`
      );
    });
  });

  describe('types', () => {
    const id = '/app/main.ts';

    it('should leave type specifiers at the original path', () => {
      const transform = createSubpathTransformer();

      expect(transform({ id, code: `import { chunk, type DebouncedFunction } from 'es-toolkit';` })?.code).toBe(
        `import { chunk } from 'es-toolkit/array/chunk'; import type { DebouncedFunction } from 'es-toolkit';`
      );
      expect(transform({ id, code: `export { chunk, type DebouncedFunction as D } from 'es-toolkit';` })?.code).toBe(
        `export { chunk } from 'es-toolkit/array/chunk'; export type { DebouncedFunction as D } from 'es-toolkit';`
      );
    });

    it('should leave types that are imported without `type`', () => {
      const transform = createSubpathTransformer();

      expect(
        transform({
          id,
          code: `import { chunk, DebouncedFunction } from 'es-toolkit';\nlet f: DebouncedFunction<any>;`,
        })?.code
      ).toBe(
        `import { chunk } from 'es-toolkit/array/chunk'; import type { DebouncedFunction } from 'es-toolkit';\nlet f: DebouncedFunction<any>;`
      );
    });

    it('should not touch imports of types only', () => {
      const transform = createSubpathTransformer();

      expect(transform({ id, code: `import type { DebouncedFunction } from 'es-toolkit';` })).toBeNull();
      expect(transform({ id, code: `import { type DebouncedFunction } from 'es-toolkit';` })).toBeNull();
    });
  });

  describe('imports that stay', () => {
    it('should keep `export *` and dynamic imports', () => {
      const transform = createSubpathTransformer();

      expect(transform({ id: '/app/main.js', code: `export * from 'es-toolkit';` })).toBeNull();
      expect(transform({ id: '/app/main.js', code: `await import('es-toolkit');` })).toBeNull();
    });

    it('should keep entry points without subpaths, and imports that are subpaths already', () => {
      const transform = createSubpathTransformer();

      expect(transform({ id: '/app/main.js', code: `import { map } from 'es-toolkit/fp';` })).toBeNull();
      expect(transform({ id: '/app/main.js', code: `import { exec } from 'es-toolkit/server';` })).toBeNull();
      expect(transform({ id: '/app/main.js', code: `import { parse } from 'es-toolkit/query-string';` })).toBeNull();
      expect(transform({ id: '/app/main.js', code: `import { a } from 'es-toolkit/types';` })).toBeNull();
      expect(transform({ id: '/app/main.js', code: `import { chunk } from 'es-toolkit/array/chunk';` })).toBeNull();
      expect(transform({ id: '/app/main.js', code: `import chunk from 'es-toolkit/compat/chunk';` })).toBeNull();
    });
  });

  it('should leave Lodash alone', () => {
    const transform = createSubpathTransformer();

    expect(
      transform({
        id: '/app/main.js',
        code: `import { chunk } from 'es-toolkit';\nimport { map, chain } from 'lodash';\nimport get from 'lodash/get';`,
      })?.code
    ).toBe(
      `import { chunk } from 'es-toolkit/array/chunk';\nimport { map, chain } from 'lodash';\nimport get from 'lodash/get';`
    );
  });

  it('should not touch files in `node_modules`', () => {
    const transform = createSubpathTransformer();

    expect(
      transform({ id: '/app/node_modules/recharts/index.js', code: `import { chunk } from 'es-toolkit';` })
    ).toBeNull();
  });
});
