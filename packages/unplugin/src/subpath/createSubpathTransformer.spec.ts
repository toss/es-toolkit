import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { Fixture } from '@fixture-kit/core';
import { createSubpathTransformer } from './createSubpathTransformer.ts';

describe('createSubpathTransformer', () => {
  describe('named imports from es-toolkit', () => {
    it('should move each function of the root to its subpath', () => {
      const transform = createSubpathTransformer();
      const code = `import { chunk, debounce as d } from 'es-toolkit';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import { chunk } from 'es-toolkit/array/chunk'; import { debounce as d } from 'es-toolkit/function/debounce';`
      );
    });

    it('should move each function of a category', () => {
      const transform = createSubpathTransformer();
      const code = `import { sum } from 'es-toolkit/math';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import { sum } from 'es-toolkit/math/sum';`);
    });

    it('should pick `math` for `sum` of es-toolkit', () => {
      const transform = createSubpathTransformer();
      const code = `import { sum } from 'es-toolkit';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import { sum } from 'es-toolkit/math/sum';`);
    });

    it('should pick `bigint` for `sum` of es-toolkit/bigint', () => {
      const transform = createSubpathTransformer();
      const code = `import { sum } from 'es-toolkit/bigint';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import { sum } from 'es-toolkit/bigint/sum';`);
    });

    it('should pick `array` for `countBy` of es-toolkit', () => {
      const transform = createSubpathTransformer();
      const code = `import { countBy } from 'es-toolkit';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import { countBy } from 'es-toolkit/array/countBy';`);
    });

    it('should pick `map` for `countBy` of es-toolkit/map', () => {
      const transform = createSubpathTransformer();
      const code = `import { countBy } from 'es-toolkit/map';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import { countBy } from 'es-toolkit/map/countBy';`);
    });

    it('should find a class in a file with a lowercase name', () => {
      const transform = createSubpathTransformer();
      const code = `import { Mutex } from 'es-toolkit';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import { Mutex } from 'es-toolkit/promise/mutex';`);
    });

    it('should find a function in the file of another function', () => {
      const transform = createSubpathTransformer();
      const code = `import { isJSONArray } from 'es-toolkit';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import { isJSONArray } from 'es-toolkit/predicate/isJSONValue';`);
    });

    it('should rename an alias', () => {
      const transform = createSubpathTransformer();
      const code = `import { assert } from 'es-toolkit';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import { invariant as assert } from 'es-toolkit/util/invariant';`);
    });

    it('should rename an alias that has a local name', () => {
      const transform = createSubpathTransformer();
      const code = `import { assert as check } from 'es-toolkit/util';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import { invariant as check } from 'es-toolkit/util/invariant';`);
    });

    it('should use the default export of es-toolkit/compat subpaths', () => {
      const transform = createSubpathTransformer();
      const code = `import { isEqual } from 'es-toolkit/compat';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import isEqual from 'es-toolkit/compat/isEqual';`);
    });

    it('should leave names that it does not know', () => {
      const transform = createSubpathTransformer();
      const code = `import { chunk, nope } from 'es-toolkit';\nnope();`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import { chunk } from 'es-toolkit/array/chunk'; import { nope } from 'es-toolkit';\nnope();`
      );
    });
  });

  describe('namespace and default imports', () => {
    it('should rewrite a namespace when every use is a known member', () => {
      const transform = createSubpathTransformer();
      const code = `import * as et from 'es-toolkit';\net.chunk([], 1); et.assert(1);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import { chunk as __esToolkit_chunk } from 'es-toolkit/array/chunk'; import { invariant as __esToolkit_assert } from 'es-toolkit/util/invariant';\n` +
          `__esToolkit_chunk([], 1); __esToolkit_assert(1);`
      );
    });

    it('should rewrite the default object of es-toolkit/compat', () => {
      const transform = createSubpathTransformer();
      const code = `import _ from 'es-toolkit/compat';\n_.map([]); _.partial(f, _, 1);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import __esToolkit_map from 'es-toolkit/compat/map'; import __esToolkit_partial from 'es-toolkit/compat/partial';\n` +
          `__esToolkit_map([]); __esToolkit_partial(f, __esToolkit_partial.placeholder, 1);`
      );
    });

    it('should keep a namespace that is used as a value', () => {
      const transform = createSubpathTransformer();
      const code = `import * as et from 'es-toolkit';\nfn(et);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
    });

    it('should keep a namespace with an unknown member', () => {
      const transform = createSubpathTransformer();
      const code = `import * as et from 'es-toolkit';\net.nope();`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
    });

    it('should keep the default object of es-toolkit/compat when it is used as a value', () => {
      const transform = createSubpathTransformer();
      const code = `import _ from 'es-toolkit/compat';\nfn(_);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
    });

    it('should keep the default object of es-toolkit/compat when it is called', () => {
      const transform = createSubpathTransformer();
      const code = `import _ from 'es-toolkit/compat';\n_([1]);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
    });

    it('should keep a namespace of es-toolkit/compat that is passed to its own function', () => {
      const transform = createSubpathTransformer();
      const code = `import * as c from 'es-toolkit/compat';\nc.partial(f, c, 1);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
    });

    it('should keep a default import that es-toolkit does not have', () => {
      const transform = createSubpathTransformer();
      const code = `import et from 'es-toolkit';\net.chunk();`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
    });

    it('should keep the default object of es-toolkit/compat with an unsupported member', () => {
      const transform = createSubpathTransformer();
      const code = `import _ from 'es-toolkit/compat';\n_.chain([1]);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
    });
  });

  describe('require', () => {
    it('should require a function from its subpath', () => {
      const transform = createSubpathTransformer();
      const code = `const { chunk } = require('es-toolkit');`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`const { chunk } = require('es-toolkit/array/chunk');`);
    });

    it('should require each function on its own, and rename aliases', () => {
      const transform = createSubpathTransformer();
      const code = `const { assert: check, sum } = require('es-toolkit');`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `const { invariant: check } = require('es-toolkit/util/invariant'), { sum } = require('es-toolkit/math/sum');`
      );
    });

    it('should require the function itself from es-toolkit/compat', () => {
      const transform = createSubpathTransformer();
      const code = `const { isEqual } = require('es-toolkit/compat');`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`const isEqual = require('es-toolkit/compat/isEqual');`);
    });

    it('should rewrite a variable that holds the library', () => {
      const transform = createSubpathTransformer();
      const code = `const et = require('es-toolkit');\net.chunk([], 1);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `const { chunk: __esToolkit_chunk } = require('es-toolkit/array/chunk');\n__esToolkit_chunk([], 1);`
      );
    });

    it('should keep a variable that is used as a value', () => {
      const transform = createSubpathTransformer();
      const code = `const et = require('es-toolkit');\nfn(et);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
    });

    it('should rewrite a member of the call', () => {
      const transform = createSubpathTransformer();
      const code = `const chunk = require('es-toolkit').chunk;`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`const chunk = require('es-toolkit/array/chunk').chunk;`);
    });

    it('should keep `default` of the call', () => {
      const transform = createSubpathTransformer();
      const code = `module.exports = require('es-toolkit/compat').default;`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
    });
  });

  describe('re-exports', () => {
    it('should move a function to its subpath', () => {
      const transform = createSubpathTransformer();
      const code = `export { chunk } from 'es-toolkit';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`export { chunk } from 'es-toolkit/array/chunk';`);
    });

    it('should move each function to its subpath, and rename aliases', () => {
      const transform = createSubpathTransformer();
      const code = `export { chunk as split, assert } from 'es-toolkit';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `export { chunk as split } from 'es-toolkit/array/chunk'; export { invariant as assert } from 'es-toolkit/util/invariant';`
      );
    });

    it('should re-export the default export of es-toolkit/compat subpaths', () => {
      const transform = createSubpathTransformer();
      const code = `export { isEqual } from 'es-toolkit/compat';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`export { default as isEqual } from 'es-toolkit/compat/isEqual';`);
    });
  });

  describe('types', () => {
    const id = '/app/main.ts';

    it('should leave type specifiers of an import at the original path', () => {
      const transform = createSubpathTransformer();
      const code = `import { chunk, type DebouncedFunction } from 'es-toolkit';`;

      const output = transform({ id, code });

      expect(output?.code).toBe(
        `import { chunk } from 'es-toolkit/array/chunk'; import type { DebouncedFunction } from 'es-toolkit';`
      );
    });

    it('should leave type specifiers of a re-export at the original path', () => {
      const transform = createSubpathTransformer();
      const code = `export { chunk, type DebouncedFunction as D } from 'es-toolkit';`;

      const output = transform({ id, code });

      expect(output?.code).toBe(
        `export { chunk } from 'es-toolkit/array/chunk'; export type { DebouncedFunction as D } from 'es-toolkit';`
      );
    });

    it('should leave types that are imported without `type`', () => {
      const transform = createSubpathTransformer();
      const code = `import { chunk, DebouncedFunction } from 'es-toolkit';\nlet f: DebouncedFunction<any>;`;

      const output = transform({ id, code });

      expect(output?.code).toBe(
        `import { chunk } from 'es-toolkit/array/chunk'; import type { DebouncedFunction } from 'es-toolkit';\nlet f: DebouncedFunction<any>;`
      );
    });

    it('should not touch `import type`', () => {
      const transform = createSubpathTransformer();
      const code = `import type { DebouncedFunction } from 'es-toolkit';`;

      const output = transform({ id, code });

      expect(output).toBeNull();
    });

    it('should not touch an import with only type specifiers', () => {
      const transform = createSubpathTransformer();
      const code = `import { type DebouncedFunction } from 'es-toolkit';`;

      const output = transform({ id, code });

      expect(output).toBeNull();
    });
  });

  describe('imports that stay', () => {
    it('should keep `export *`', () => {
      const transform = createSubpathTransformer();
      const code = `export * from 'es-toolkit';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
    });

    it('should keep a dynamic import', () => {
      const transform = createSubpathTransformer();
      const code = `await import('es-toolkit');`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
    });

    it('should keep es-toolkit/fp', () => {
      const transform = createSubpathTransformer();
      const code = `import { map } from 'es-toolkit/fp';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
    });

    it('should keep es-toolkit/server', () => {
      const transform = createSubpathTransformer();
      const code = `import { exec } from 'es-toolkit/server';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
    });

    it('should keep es-toolkit/query-string', () => {
      const transform = createSubpathTransformer();
      const code = `import { parse } from 'es-toolkit/query-string';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
    });

    it('should keep es-toolkit/types', () => {
      const transform = createSubpathTransformer();
      const code = `import { a } from 'es-toolkit/types';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
    });

    it('should keep an import that is a subpath already', () => {
      const transform = createSubpathTransformer();
      const code = `import { chunk } from 'es-toolkit/array/chunk';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
    });

    it('should keep an import that is a subpath of es-toolkit/compat already', () => {
      const transform = createSubpathTransformer();
      const code = `import chunk from 'es-toolkit/compat/chunk';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
    });
  });

  it('should leave Lodash alone', () => {
    const transform = createSubpathTransformer();
    const code = `import { chunk } from 'es-toolkit';\nimport { map, chain } from 'lodash';\nimport get from 'lodash/get';`;

    const output = transform({ id: '/app/main.js', code });

    expect(output?.code).toBe(
      `import { chunk } from 'es-toolkit/array/chunk';\nimport { map, chain } from 'lodash';\nimport get from 'lodash/get';`
    );
  });

  describe('include and exclude', () => {
    it('should not touch a dependency by default', () => {
      const transform = createSubpathTransformer();
      const code = `import { chunk } from 'es-toolkit';`;

      const output = transform({ id: '/app/node_modules/recharts/index.js', code });

      expect(output).toBeNull();
    });

    it('should rewrite the imports of a dependency with `exclude.files: []`', () => {
      const transform = createSubpathTransformer({ exclude: { files: [] } });
      const code = `import { chunk } from 'es-toolkit';`;

      const output = transform({ id: '/app/node_modules/recharts/index.js', code });

      expect(output?.code).toBe(`import { chunk } from 'es-toolkit/array/chunk';`);
    });

    it('should not touch es-toolkit itself', () => {
      const transform = createSubpathTransformer({ exclude: { files: [] } });
      const code = `import { chunk } from 'es-toolkit';`;

      const output = transform({ id: '/app/node_modules/es-toolkit/dist/index.js', code });

      expect(output).toBeNull();
    });

    it('should not touch a dependency that has its own version of es-toolkit', async () => {
      await using fixture = await Fixture.create({
        node_modules: {
          recharts: {
            'index.js': '',
            node_modules: {
              'es-toolkit': {
                'package.json': JSON.stringify({ name: 'es-toolkit', version: '1.53.0', main: 'index.js' }),
                'index.js': '',
              },
            },
          },
        },
      });

      const transform = createSubpathTransformer({ exclude: { files: [] } });
      const code = `import { chunk } from 'es-toolkit';`;

      const output = transform({ id: path.join(fixture.root, 'node_modules/recharts/index.js'), code });

      expect(output).toBeNull();
    });

    it('should only rewrite the files in `include.files`', () => {
      const transform = createSubpathTransformer({ include: { files: ['/app/src/**'] } });
      const code = `import { chunk } from 'es-toolkit';`;

      const included = transform({ id: '/app/src/main.js', code });
      const others = transform({ id: '/app/legacy/main.js', code });

      expect(included?.code).toBe(`import { chunk } from 'es-toolkit/array/chunk';`);
      expect(others).toBeNull();
    });

    it('should not touch the files in `exclude.files`', () => {
      const transform = createSubpathTransformer({ exclude: { files: ['/app/legacy/**'] } });
      const code = `import { chunk } from 'es-toolkit';`;

      const output = transform({ id: '/app/legacy/main.js', code });

      expect(output).toBeNull();
    });

    it('should leave the functions in `exclude.functionNames` at the original path', () => {
      const transform = createSubpathTransformer({ exclude: { functionNames: ['cloneDeep'] } });
      const code = `import { chunk, cloneDeep } from 'es-toolkit';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import { chunk } from 'es-toolkit/array/chunk'; import { cloneDeep } from 'es-toolkit';`
      );
    });
  });
});
