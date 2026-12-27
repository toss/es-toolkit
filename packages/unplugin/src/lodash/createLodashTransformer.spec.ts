import { describe, expect, it } from 'vitest';
import { createLodashTransformer } from './createLodashTransformer.ts';
import { LodashReport } from './LodashReport.ts';

describe('createLodashTransformer', () => {
  describe('named imports from Lodash', () => {
    it('should move each function to its subpath', () => {
      const transform = createLodashTransformer();

      expect(transform({ id: '/app/main.js', code: `import { isEqual, get as g } from 'lodash';` })?.code).toBe(
        `import isEqual from 'es-toolkit/compat/isEqual'; import g from 'es-toolkit/compat/get';`
      );
      expect(transform({ id: '/app/main.js', code: `import { isEqual, get as g } from "lodash-es"` })?.code).toBe(
        `import isEqual from 'es-toolkit/compat/isEqual'; import g from 'es-toolkit/compat/get';`
      );
    });

    it('should leave only the unsupported functions in Lodash, and report them', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      const output = transform({
        id: '/app/main.js',
        code: `import { sortedUniq, uniq } from 'lodash';\nsortedUniq(uniq([1]));`,
      });
      const { keptLodash } = report.getModule('/app/main.js')!;

      expect(output?.code).toBe(
        `import uniq from 'es-toolkit/compat/uniq'; import { sortedUniq } from 'lodash';\nsortedUniq(uniq([1]));`
      );
      expect(keptLodash).toEqual(['sortedUniq']);
    });

    it('should not touch a declaration without supported functions', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      const output = transform({
        id: '/app/main.js',
        code: `import { chain, tap as t } from 'lodash'; chain(1); t(1);`,
      });
      const { keptLodash } = report.getModule('/app/main.js')!;

      expect(output).toBeNull();
      expect(keptLodash).toEqual(['chain', 'tap']);
    });

    it('should map functions without a subpath to the function they are an alias of', () => {
      const transform = createLodashTransformer();

      expect(transform({ id: '/app/main.js', code: `import { entries, entriesIn } from 'lodash';` })?.code).toBe(
        `import entries from 'es-toolkit/compat/toPairs'; import entriesIn from 'es-toolkit/compat/toPairsIn';`
      );
    });

    it('should read multi-line imports, comments, and string names', () => {
      const transform = createLodashTransformer();

      expect(
        transform({
          id: '/app/main.js',
          code: `import {\n  isEqual, // compare\n  'get' as g,\n} from 'lodash';\nfoo();`,
        })?.code
      ).toBe(`import isEqual from 'es-toolkit/compat/isEqual'; import g from 'es-toolkit/compat/get';\nfoo();`);
    });

    it('should handle a default import next to named imports', () => {
      const transform = createLodashTransformer();

      expect(
        transform({ id: '/app/main.js', code: `import _, { uniq } from 'lodash';\n_.map(uniq([1]));` })?.code
      ).toBe(
        `import __esToolkit_map from 'es-toolkit/compat/map'; import uniq from 'es-toolkit/compat/uniq';\n__esToolkit_map(uniq([1]));`
      );
      expect(
        transform({ id: '/app/main.js', code: `import _, { uniq } from 'lodash';\n_.chain(uniq([1]));` })?.code
      ).toBe(`import uniq from 'es-toolkit/compat/uniq'; import _ from 'lodash';\n_.chain(uniq([1]));`);
    });

    it('should not touch text that only looks like an import', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      const code = `// import { isEqual } from 'lodash';\nconst text = "import _ from 'lodash'";`;

      expect(transform({ id: '/app/main.js', code })).toBeNull();
      transform({ id: '/app/main.js', code });

      expect(report.getModule('/app/main.js')?.keptLodash).toEqual([]);
    });

    it('should keep offsets right after non-ASCII characters', () => {
      const transform = createLodashTransformer();

      expect(
        transform({ id: '/app/main.js', code: `const text = '한글 😀';\nimport _ from 'lodash';\n_.map([text]);` })
          ?.code
      ).toBe(`const text = '한글 😀';\nimport __esToolkit_map from 'es-toolkit/compat/map';\n__esToolkit_map([text]);`);
    });
  });

  describe('the `_` object', () => {
    it('should rewrite member access of a default import', () => {
      const transform = createLodashTransformer();

      expect(
        transform({
          id: '/app/main.js',
          code: `import _ from 'lodash';\n_.isEqual(1, 2); _.isEqual(3, 4); _.get({}, 'a');`,
        })?.code
      ).toBe(
        `import __esToolkit_isEqual from 'es-toolkit/compat/isEqual'; import __esToolkit_get from 'es-toolkit/compat/get';\n` +
          `__esToolkit_isEqual(1, 2); __esToolkit_isEqual(3, 4); __esToolkit_get({}, 'a');`
      );
    });

    it('should rewrite member access of a namespace import', () => {
      const transform = createLodashTransformer();

      expect(transform({ id: '/app/main.js', code: `import * as L from 'lodash-es';\nL.chunk([1], 1);` })?.code).toBe(
        `import __esToolkit_chunk from 'es-toolkit/compat/chunk';\n__esToolkit_chunk([1], 1);`
      );
    });

    it('should rewrite `default` imported by name', () => {
      const transform = createLodashTransformer();

      expect(
        transform({ id: '/app/main.js', code: `import { default as _ } from 'lodash';\n_.chunk([1], 1);` })?.code
      ).toBe(`import __esToolkit_chunk from 'es-toolkit/compat/chunk';\n__esToolkit_chunk([1], 1);`);
    });

    it('should rewrite string access, optional access, and nested members', () => {
      const transform = createLodashTransformer();

      expect(
        transform({
          id: '/app/main.js',
          code: `import _ from 'lodash';\n_['map']([1]); _?.map?.([1]); _.memoize.Cache; [1].map(_.identity);`,
        })?.code
      ).toBe(
        `import __esToolkit_map from 'es-toolkit/compat/map'; import __esToolkit_memoize from 'es-toolkit/compat/memoize'; import __esToolkit_identity from 'es-toolkit/compat/identity';\n` +
          `__esToolkit_map([1]); __esToolkit_map?.([1]); __esToolkit_memoize.Cache; [1].map(__esToolkit_identity);`
      );
    });

    it('should add a suffix when the generated name is taken', () => {
      const transform = createLodashTransformer();

      expect(
        transform({
          id: '/app/main.js',
          code: `import _ from 'lodash';\nconst __esToolkit_map = 1;\n_.map([__esToolkit_map]);`,
        })?.code
      ).toBe(
        `import __esToolkit_map_1 from 'es-toolkit/compat/map';\nconst __esToolkit_map = 1;\n__esToolkit_map_1([__esToolkit_map]);`
      );
    });

    it('should share one import between two names for the same library', () => {
      const transform = createLodashTransformer();

      expect(
        transform({
          id: '/app/main.js',
          code: `import _ from 'lodash';\nimport * as L from 'lodash-es';\n_.map([]); L.map([]);`,
        })?.code
      ).toBe(`import __esToolkit_map from 'es-toolkit/compat/map';\n;\n__esToolkit_map([]); __esToolkit_map([]);`);
    });

    it('should remove an import that is not used', () => {
      const transform = createLodashTransformer();

      expect(transform({ id: '/app/main.js', code: `foo()\nimport _ from 'lodash'\n(bar)()` })?.code).toBe(
        `foo()\n;\n(bar)()`
      );
    });
  });

  describe('scopes', () => {
    it('should not mix up `_` with a parameter or a variable of the same name', () => {
      const transform = createLodashTransformer();

      expect(
        transform({
          id: '/app/main.js',
          code:
            `import _ from 'lodash';\n` +
            `_.map([1], _ => _.name);\n` +
            `function a(_) { return _(1); }\n` +
            `function b() { { let _ = {}; _.chain; } return _.get({}, 'a'); }\n` +
            `try {} catch (_) { _.chain(); }\n` +
            `for (const _ of []) { _(); }\n` +
            `const c = function _() { return _.chain; };\n` +
            `const d = class _ { static x = _.chain; };\n` +
            `const e = ({ _ }, [f = _]) => _.chain;`,
        })?.code
      ).toBe(
        `import __esToolkit_map from 'es-toolkit/compat/map'; import __esToolkit_get from 'es-toolkit/compat/get';\n` +
          `__esToolkit_map([1], _ => _.name);\n` +
          `function a(_) { return _(1); }\n` +
          `function b() { { let _ = {}; _.chain; } return __esToolkit_get({}, 'a'); }\n` +
          `try {} catch (_) { _.chain(); }\n` +
          `for (const _ of []) { _(); }\n` +
          `const c = function _() { return _.chain; };\n` +
          `const d = class _ { static x = _.chain; };\n` +
          `const e = ({ _ }, [f = _]) => _.chain;`
      );
    });

    it('should treat a hoisted `var` as the variable of the whole function', () => {
      const transform = createLodashTransformer();

      expect(
        transform({
          id: '/app/main.js',
          code: `import _ from 'lodash';\nfunction f() { _.chain; if (1) { var _ = {}; } }\n_.map([]);`,
        })?.code
      ).toBe(
        `import __esToolkit_map from 'es-toolkit/compat/map';\nfunction f() { _.chain; if (1) { var _ = {}; } }\n__esToolkit_map([]);`
      );
    });

    it('should read the outer variable in a default parameter', () => {
      const transform = createLodashTransformer();

      expect(
        transform({
          id: '/app/main.js',
          code: `import _ from 'lodash';\nfunction f(a = _.noop) { var _ = 1; return _; }`,
        })?.code
      ).toBe(
        `import __esToolkit_noop from 'es-toolkit/compat/noop';\nfunction f(a = __esToolkit_noop) { var _ = 1; return _; }`
      );
    });

    it('should ignore property names, labels, and object keys', () => {
      const transform = createLodashTransformer();

      expect(
        transform({
          id: '/app/main.js',
          code: `import _ from 'lodash';\n_: for (;;) { break _; }\nx._; ({ _: 1 }); class A { _() {} _ = _.noop; }`,
        })?.code
      ).toBe(
        `import __esToolkit_noop from 'es-toolkit/compat/noop';\n_: for (;;) { break _; }\nx._; ({ _: 1 }); class A { _() {} _ = __esToolkit_noop; }`
      );
    });
  });

  describe('`_` as a placeholder', () => {
    it('should replace placeholder arguments with the placeholder of the function', () => {
      const transform = createLodashTransformer();

      expect(transform({ id: '/app/main.js', code: `import _ from 'lodash';\n_.partial(f, _, 2);` })?.code).toBe(
        `import __esToolkit_partial from 'es-toolkit/compat/partial';\n__esToolkit_partial(f, __esToolkit_partial.placeholder, 2);`
      );
      expect(transform({ id: '/app/main.js', code: `import _ from 'lodash';\n_.partialRight(f, _, 2);` })?.code).toBe(
        `import __esToolkit_partialRight from 'es-toolkit/compat/partialRight';\n__esToolkit_partialRight(f, __esToolkit_partialRight.placeholder, 2);`
      );
      expect(transform({ id: '/app/main.js', code: `import _ from 'lodash';\n_.bind(f, null, _, 2);` })?.code).toBe(
        `import __esToolkit_bind from 'es-toolkit/compat/bind';\n__esToolkit_bind(f, null, __esToolkit_bind.placeholder, 2);`
      );
      expect(transform({ id: '/app/main.js', code: `import _ from 'lodash';\n_.bindKey(o, 'f', _, 2);` })?.code).toBe(
        `import __esToolkit_bindKey from 'es-toolkit/compat/bindKey';\n__esToolkit_bindKey(o, 'f', __esToolkit_bindKey.placeholder, 2);`
      );
      expect(transform({ id: '/app/main.js', code: `import _ from 'lodash';\n_.curry(f)(_, 2)(1);` })?.code).toBe(
        `import __esToolkit_curry from 'es-toolkit/compat/curry';\n__esToolkit_curry(f)(__esToolkit_curry.placeholder, 2)(1);`
      );
      expect(transform({ id: '/app/main.js', code: `import _ from 'lodash';\n_.curryRight(f)(1)(_, 2);` })?.code).toBe(
        `import __esToolkit_curryRight from 'es-toolkit/compat/curryRight';\n__esToolkit_curryRight(f)(1)(__esToolkit_curryRight.placeholder, 2);`
      );
    });

    it('should work for a namespace import and for `require`', () => {
      const transform = createLodashTransformer();

      expect(transform({ id: '/app/main.js', code: `import * as _ from 'lodash';\n_.partial(f, _, 2);` })?.code).toBe(
        `import __esToolkit_partial from 'es-toolkit/compat/partial';\n__esToolkit_partial(f, __esToolkit_partial.placeholder, 2);`
      );
      expect(transform({ id: '/app/main.js', code: `const _ = require('lodash');\n_.partial(f, _, 2);` })?.code).toBe(
        `const __esToolkit_partial = require('es-toolkit/compat/partial');\n__esToolkit_partial(f, __esToolkit_partial.placeholder, 2);`
      );
    });

    it('should not take the `this` argument of `bind` for a placeholder', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      const output = transform({ id: '/app/main.js', code: `import _ from 'lodash';\n_.bind(f, _);` });
      const { usesCompatObject } = report.getModule('/app/main.js')!;

      expect(output?.code).toBe(`import _ from 'es-toolkit/compat';\n_.bind(f, _);`);
      expect(usesCompatObject).toBe(true);
    });
  });

  describe('`_` in ways that need Lodash', () => {
    it('should keep Lodash when `_` is called', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      expect(
        transform({ id: '/app/main.js', code: `import _ from 'lodash';\n_([1]).map(f).value(); _.map([]);` })
      ).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_(…)'], usesCompatObject: false });
      expect(transform({ id: '/app/main.js', code: `import _ from 'lodash';\nnew _([1]);` })).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_(…)'], usesCompatObject: false });
      expect(
        transform({ id: '/app/main.js', code: `const _ = require('lodash');\n_([1]).map(f).value();` })
      ).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_(…)'], usesCompatObject: false });
    });

    it('should keep Lodash when an unsupported member is used', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      expect(transform({ id: '/app/main.js', code: `import _ from 'lodash';\n_.chain([1]); _.map([]);` })).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_.chain'], usesCompatObject: false });
      expect(transform({ id: '/app/main.js', code: `import _ from 'lodash';\n_.mixin({});` })).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_.mixin'], usesCompatObject: false });
      expect(transform({ id: '/app/main.js', code: `import _ from 'lodash';\nconsole.log(_.VERSION);` })).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_.VERSION'], usesCompatObject: false });
      expect(
        transform({ id: '/app/main.js', code: `import * as _ from 'lodash';\n_.tap(1, f); _.thru(1, f);` })
      ).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_.tap', '_.thru'], usesCompatObject: false });
    });

    it('should keep Lodash even if `_` is also used as a value', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      expect(transform({ id: '/app/main.js', code: `import _ from 'lodash';\nfn(_); _.chain([1]);` })).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_.chain'], usesCompatObject: false });
    });

    it('should keep Lodash when an unsupported member is destructured', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      expect(transform({ id: '/app/main.js', code: `import _ from 'lodash';\nconst { chain, map } = _;` })).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_.chain'], usesCompatObject: false });
    });

    it('should keep Lodash when it is changed', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      expect(transform({ id: '/app/main.js', code: `import _ from 'lodash';\n_.map = f;` })).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_.map = …'], usesCompatObject: false });
      expect(transform({ id: '/app/main.js', code: `import _ from 'lodash';\ndelete _.map;` })).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_.map = …'], usesCompatObject: false });
      expect(transform({ id: '/app/main.js', code: `let _ = require('lodash');\n_ = f;` })).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_ = …'], usesCompatObject: false });
    });
  });

  describe('`_` as a value', () => {
    it('should use the default object of es-toolkit/compat, and leave member access alone', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      expect(transform({ id: '/app/main.js', code: `import _ from 'lodash';\nfn(_); _.isEqual(1, 2);` })?.code).toBe(
        `import _ from 'es-toolkit/compat';\nfn(_); _.isEqual(1, 2);`
      );
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: true });
      expect(transform({ id: '/app/main.js', code: `import _ from 'lodash';\n_[name]();` })?.code).toBe(
        `import _ from 'es-toolkit/compat';\n_[name]();`
      );
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: true });
      expect(transform({ id: '/app/main.js', code: `import _ from 'lodash';\n({ ..._ });` })?.code).toBe(
        `import _ from 'es-toolkit/compat';\n({ ..._ });`
      );
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: true });
      expect(transform({ id: '/app/main.js', code: `import _ from 'lodash';\n({ _ });` })?.code).toBe(
        `import _ from 'es-toolkit/compat';\n({ _ });`
      );
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: true });
      expect(transform({ id: '/app/main.js', code: `import _ from 'lodash';\nexport { _ };` })?.code).toBe(
        `import _ from 'es-toolkit/compat';\nexport { _ };`
      );
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: true });
      expect(transform({ id: '/app/main.js', code: `import _ from 'lodash';\nconst { map } = _;` })?.code).toBe(
        `import _ from 'es-toolkit/compat';\nconst { map } = _;`
      );
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: true });
    });

    it('should turn a namespace import into a default import', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      expect(transform({ id: '/app/main.js', code: `import * as _ from 'lodash';\nfn(_);` })?.code).toBe(
        `import _ from 'es-toolkit/compat';\nfn(_);`
      );
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: true });
    });

    it('should read `default` with `require`', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      expect(transform({ id: '/app/main.js', code: `const _ = require('lodash');\nfn(_);` })?.code).toBe(
        `const _ = require('es-toolkit/compat').default;\nfn(_);`
      );
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: true });
      expect(transform({ id: '/app/main.js', code: `export const _ = require('lodash');` })?.code).toBe(
        `export const _ = require('es-toolkit/compat').default;`
      );
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: true });
    });

    it('should move named imports of the same declaration to subpaths', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      expect(transform({ id: '/app/main.js', code: `import _, { map } from 'lodash';\nfn(_, map);` })?.code).toBe(
        `import _ from 'es-toolkit/compat'; import map from 'es-toolkit/compat/map';\nfn(_, map);`
      );
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: true });
    });
  });

  describe('modules that hold one Lodash function', () => {
    it('should rewrite `lodash/{function}`', () => {
      const transform = createLodashTransformer();

      expect(transform({ id: '/app/main.js', code: `import isEqual from 'lodash/isEqual';` })?.code).toBe(
        `import isEqual from 'es-toolkit/compat/isEqual';`
      );
      expect(transform({ id: '/app/main.js', code: `import isEqual from 'lodash/isEqual.js';` })?.code).toBe(
        `import isEqual from 'es-toolkit/compat/isEqual';`
      );
      expect(transform({ id: '/app/main.js', code: `import isEqual from "lodash-es/isEqual";` })?.code).toBe(
        `import isEqual from "es-toolkit/compat/isEqual";`
      );
      expect(transform({ id: '/app/main.js', code: `import isEqual from 'lodash-es/isEqual.js';` })?.code).toBe(
        `import isEqual from 'es-toolkit/compat/isEqual';`
      );
      expect(transform({ id: '/app/main.js', code: `import { default as eq } from 'lodash/isEqual';` })?.code).toBe(
        `import { default as eq } from 'es-toolkit/compat/isEqual';`
      );
      expect(transform({ id: '/app/main.js', code: `import toPairs from 'lodash/entries';` })?.code).toBe(
        `import toPairs from 'es-toolkit/compat/toPairs';`
      );
      expect(
        transform({ id: '/app/main.js', code: `export { default as isEqual } from 'lodash/isEqual';` })?.code
      ).toBe(`export { default as isEqual } from 'es-toolkit/compat/isEqual';`);
    });

    it('should rewrite `lodash.{function}`', () => {
      const transform = createLodashTransformer();

      expect(transform({ id: '/app/main.js', code: `import isEqual from 'lodash.isequal';` })?.code).toBe(
        `import isEqual from 'es-toolkit/compat/isEqual';`
      );
      expect(transform({ id: '/app/main.js', code: `import cloneDeep from 'lodash.clonedeep';` })?.code).toBe(
        `import cloneDeep from 'es-toolkit/compat/cloneDeep';`
      );
    });

    it('should turn a namespace that is used as the function into a default import', () => {
      const transform = createLodashTransformer();

      expect(
        transform({ id: '/app/main.js', code: `import * as debounce from 'lodash/debounce';\ndebounce(f);` })?.code
      ).toBe(`import debounce from 'es-toolkit/compat/debounce';\ndebounce(f);`);
      expect(
        transform({ id: '/app/main.js', code: `import * as ns from 'lodash/debounce';\nns.default(f);` })?.code
      ).toBe(`import * as ns from 'es-toolkit/compat/debounce';\nns.default(f);`);
    });

    it('should rewrite a dynamic import of one function', () => {
      const transform = createLodashTransformer();

      expect(
        transform({ id: '/app/main.js', code: `const { default: get } = await import('lodash/get');` })?.code
      ).toBe(`const { default: get } = await import('es-toolkit/compat/get');`);
    });

    it('should keep names that the subpath does not export', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      const output = transform({ id: '/app/main.js', code: `import partial, { placeholder } from 'lodash/partial';` });
      const { keptLodash } = report.getModule('/app/main.js')!;

      expect(output).toBeNull();
      expect(keptLodash).toEqual(['lodash/partial']);
    });
  });

  describe('require', () => {
    it('should replace the string of `lodash/{function}` and `lodash.{function}` anywhere', () => {
      const transform = createLodashTransformer();

      expect(transform({ id: '/app/main.js', code: `var isEqual = require('lodash/isEqual');` })?.code).toBe(
        `var isEqual = require('es-toolkit/compat/isEqual');`
      );
      expect(
        transform({
          id: '/app/main.js',
          code: `function f() { return interop(require("lodash.isequal")).default(1, 2); }`,
        })?.code
      ).toBe(`function f() { return interop(require("es-toolkit/compat/isEqual")).default(1, 2); }`);
    });

    it('should require each destructured function on its own', () => {
      const transform = createLodashTransformer();

      expect(transform({ id: '/app/main.js', code: `const { isEqual, get: read } = require('lodash');` })?.code).toBe(
        `const isEqual = require('es-toolkit/compat/isEqual'), read = require('es-toolkit/compat/get');`
      );
      expect(
        transform({ id: '/app/main.js', code: `function f() { var a = 1, { map } = require('lodash'), b = 2; }` })?.code
      ).toBe(`function f() { var a = 1, map = require('es-toolkit/compat/map'), b = 2; }`);
    });

    it('should leave unsupported functions in Lodash', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      const output = transform({ id: '/app/main.js', code: `const { sortedUniq, uniq } = require('lodash');` });
      const { keptLodash } = report.getModule('/app/main.js')!;

      expect(output?.code).toBe(`const uniq = require('es-toolkit/compat/uniq'), { sortedUniq } = require('lodash');`);
      expect(keptLodash).toEqual(['sortedUniq']);
    });

    it('should keep a pattern with rest or computed names', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      const output = transform({ id: '/app/main.js', code: `const { map, ...rest } = require('lodash');` });
      const { keptLodash } = report.getModule('/app/main.js')!;

      expect(output).toBeNull();
      expect(keptLodash).toEqual([`{ map, ...rest } = require('lodash')`]);
    });

    it('should rewrite `_` like an import', () => {
      const transform = createLodashTransformer();

      expect(
        transform({ id: '/app/main.js', code: `const _ = require('lodash');\n_.map(_.get({}, 'a'));` })?.code
      ).toBe(
        `const __esToolkit_map = require('es-toolkit/compat/map'), __esToolkit_get = require('es-toolkit/compat/get');\n` +
          `__esToolkit_map(__esToolkit_get({}, 'a'));`
      );
      expect(transform({ id: '/app/main.js', code: `var a = 1, _ = require('lodash'), b = _.now();` })?.code).toBe(
        `var a = 1, __esToolkit_now = require('es-toolkit/compat/now'), b = __esToolkit_now();`
      );
    });

    it('should rewrite code compiled by TypeScript', () => {
      const transform = createLodashTransformer();

      expect(
        transform({ id: '/app/main.js', code: `var lodash_1 = require("lodash");\n(0, lodash_1.isEqual)(1, 2);` })?.code
      ).toBe(`var __esToolkit_isEqual = require('es-toolkit/compat/isEqual');\n(0, __esToolkit_isEqual)(1, 2);`);
    });

    it('should give each variable its own names', () => {
      const transform = createLodashTransformer();

      expect(
        transform({
          id: '/app/main.js',
          code: `function f() { var _ = require('lodash'); return _.map; }\nfunction g() { var _ = require('lodash'); return _.map; }`,
        })?.code
      ).toBe(
        `function f() { var __esToolkit_map = require('es-toolkit/compat/map'); return __esToolkit_map; }\n` +
          `function g() { var __esToolkit_map_1 = require('es-toolkit/compat/map'); return __esToolkit_map_1; }`
      );
    });

    it('should remove a variable that is not used', () => {
      const transform = createLodashTransformer();

      expect(transform({ id: '/app/main.js', code: `var _ = require('lodash');\nfoo();` })?.code).toBe(`;\nfoo();`);
      expect(transform({ id: '/app/main.js', code: `var a = 1, _ = require('lodash');` })?.code).toBe(
        `var a = 1, _ = undefined;`
      );
    });

    it('should rewrite a member of the call', () => {
      const transform = createLodashTransformer();

      expect(transform({ id: '/app/main.js', code: `module.exports = require('lodash').isEqual;` })?.code).toBe(
        `module.exports = require('es-toolkit/compat/isEqual');`
      );
    });

    it('should keep `require` in a place where the use of Lodash is unknown', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      const output = transform({ id: '/app/main.js', code: `module.exports = factory(require('lodash'));` });
      const { keptLodash } = report.getModule('/app/main.js')!;

      expect(output).toBeNull();
      expect(keptLodash).toEqual([`require('lodash')`]);
    });

    it('should ignore a local function named `require`', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      const output = transform({
        id: '/app/main.js',
        code: `(function (require, module) { require('lodash/isEqual'); })(a, b);`,
      });
      const { keptLodash } = report.getModule('/app/main.js')!;

      expect(output).toBeNull();
      expect(keptLodash).toEqual([]);
    });

    it('should parse a CommonJS file that returns at the top level', () => {
      const transform = createLodashTransformer();

      expect(transform({ id: '/app/main.js', code: `if (x) return;\nrequire('lodash/map');` })?.code).toBe(
        `if (x) return;\nrequire('es-toolkit/compat/map');`
      );
    });
  });

  describe('re-exports', () => {
    it('should move each function to its subpath', () => {
      const transform = createLodashTransformer();

      expect(transform({ id: '/app/main.js', code: `export { isEqual } from 'lodash';` })?.code).toBe(
        `export { default as isEqual } from 'es-toolkit/compat/isEqual';`
      );
      expect(
        transform({ id: '/app/main.js', code: `export { isEqual as eq, get as default } from 'lodash';` })?.code
      ).toBe(
        `export { default as eq } from 'es-toolkit/compat/isEqual'; export { default } from 'es-toolkit/compat/get';`
      );
    });

    it('should leave unsupported functions in Lodash', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      const output = transform({ id: '/app/main.js', code: `export { chain, map } from 'lodash';` });
      const { keptLodash } = report.getModule('/app/main.js')!;

      expect(output?.code).toBe(
        `export { default as map } from 'es-toolkit/compat/map'; export { chain } from 'lodash';`
      );
      expect(keptLodash).toEqual(['chain']);
    });

    it('should treat a re-exported `_` as a value', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      const output = transform({ id: '/app/main.js', code: `export { default as _ } from 'lodash';` });
      const { usesCompatObject } = report.getModule('/app/main.js')!;

      expect(output?.code).toBe(`export { default as _ } from 'es-toolkit/compat';`);
      expect(usesCompatObject).toBe(true);
    });
  });

  describe('code that stays in Lodash with a report', () => {
    it('should keep `export *`, dynamic imports, and dynamic `require`', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      expect(transform({ id: '/app/main.js', code: `export * from 'lodash';` })).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({
        keptLodash: [`export * from 'lodash'`],
        usesCompatObject: false,
      });
      expect(transform({ id: '/app/main.js', code: `export * as _ from 'lodash';` })).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({
        keptLodash: [`export * as _ from 'lodash'`],
        usesCompatObject: false,
      });
      expect(transform({ id: '/app/main.js', code: `const _ = await import('lodash');` })).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [`import('lodash')`], usesCompatObject: false });
      expect(transform({ id: '/app/main.js', code: `const name = 'lodash'; require(name);` })).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [`require(name)`], usesCompatObject: false });
      expect(transform({ id: '/app/main.js', code: 'require(`lodash/${name}`);' })).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({
        keptLodash: ['require(`lodash/${name}`)'],
        usesCompatObject: false,
      });
    });

    it('should not report `require` of a name that has nothing to do with Lodash', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      expect(
        transform({
          id: '/app/main.js',
          code: `const text = 'lodash'; const name = './a'; require(name); require(other);`,
        })
      ).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: false });
    });

    it('should keep `lodash/fp`, internal modules, and unsupported functions', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      expect(transform({ id: '/app/main.js', code: `import fp from 'lodash/fp';` })).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['lodash/fp'], usesCompatObject: false });
      expect(transform({ id: '/app/main.js', code: `import map from 'lodash/fp/map';` })).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['lodash/fp/map'], usesCompatObject: false });
      expect(transform({ id: '/app/main.js', code: `const baseGet = require('lodash/_baseGet');` })).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['lodash/_baseGet'], usesCompatObject: false });
      expect(transform({ id: '/app/main.js', code: `import chain from 'lodash/chain';` })).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['lodash/chain'], usesCompatObject: false });
      expect(transform({ id: '/app/main.js', code: `import sortedUniq from 'lodash.sorteduniq';` })).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['lodash.sorteduniq'], usesCompatObject: false });
    });

    it('should not touch packages with similar names', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      expect(
        transform({
          id: '/app/main.js',
          code: `import a from 'lodash-webpack-plugin'; import b from './lodash'; import c from 'lodashes';`,
        })
      ).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: false });
    });

    it('should report a file that cannot be parsed', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      expect(transform({ id: '/app/main.js', code: `import _ from 'lodash'; const x: number = 1;` })).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({
        keptLodash: ['(the file could not be parsed)'],
        usesCompatObject: false,
      });
      transform({ id: '/app/App.vue', code: `<script>import _ from 'lodash'</script>` });

      expect(report.getModule('/app/App.vue')?.keptLodash).toEqual([
        '(the file is not compiled yet: put this plugin after the one that compiles it)',
      ]);
    });
  });

  describe('TypeScript and JSX', () => {
    const id = '/app/main.ts';

    it('should not touch types', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      const code =
        `import type { DebouncedFunc } from 'lodash';\n` +
        `import type _ from 'lodash';\n` +
        `type Lodash = typeof import('lodash');`;

      expect(transform({ id, code })).toBeNull();
      transform({ id, code });

      expect(report.getModule(id)?.keptLodash).toEqual([]);
    });

    it('should leave type specifiers in a type-only import', () => {
      const transform = createLodashTransformer();

      expect(transform({ id, code: `import { debounce, type DebouncedFunc } from 'lodash';` })?.code).toBe(
        `import debounce from 'es-toolkit/compat/debounce'; import type { DebouncedFunc } from 'lodash';`
      );
    });

    it('should not report names that are only used as types', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      const output = transform({
        id,
        code: `import { debounce, DebouncedFunc } from 'lodash';\nconst f: DebouncedFunc<any> = debounce(g);`,
      });
      const { keptLodash } = report.getModule(id)!;

      expect(output?.code).toBe(
        `import debounce from 'es-toolkit/compat/debounce'; import type { DebouncedFunc } from 'lodash';\nconst f: DebouncedFunc<any> = debounce(g);`
      );
      expect(keptLodash).toEqual([]);
    });

    it('should ignore types when it looks at how `_` is used', () => {
      const transform = createLodashTransformer();

      expect(
        transform({
          id,
          code: `import _ from 'lodash';\nlet a: _.Dictionary<string>, b: typeof _;\n_.map(a as _.List<any>);`,
        })?.code
      ).toBe(
        `import __esToolkit_map from 'es-toolkit/compat/map';\nlet a: _.Dictionary<string>, b: typeof _;\n__esToolkit_map(a as _.List<any>);`
      );
    });

    it('should see through type assertions', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      expect(
        transform({ id, code: `import _ from 'lodash';\n(_ as any).partial(f, _ as any, 2); _!.map([]);` })?.code
      ).toBe(
        `import __esToolkit_partial from 'es-toolkit/compat/partial'; import __esToolkit_map from 'es-toolkit/compat/map';\n` +
          `__esToolkit_partial(f, __esToolkit_partial.placeholder, 2); __esToolkit_map([]);`
      );
      transform({ id, code: `import _ from 'lodash';\n(_ as any).chain([1]);` });

      expect(report.getModule(id)?.keptLodash).toEqual(['_.chain']);
    });

    it('should rewrite `import = require()` of one function', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });

      expect(transform({ id: '/app/main.cts', code: `import isEqual = require('lodash/isEqual');` })?.code).toBe(
        `import isEqual = require('es-toolkit/compat/isEqual');`
      );
      transform({ id: '/app/main.cts', code: `import _ = require('lodash');` });

      expect(report.getModule('/app/main.cts')?.keptLodash).toEqual([`import = require('lodash')`]);
    });

    it('should parse JSX in `.js` and `.tsx` files', () => {
      const transform = createLodashTransformer();

      const code = `import _ from 'lodash';\nexport default () => <a b={_.noop}>{_.map([])}</a>;`;
      const expected = `import __esToolkit_noop from 'es-toolkit/compat/noop'; import __esToolkit_map from 'es-toolkit/compat/map';\nexport default () => <a b={__esToolkit_noop}>{__esToolkit_map([])}</a>;`;

      expect(transform({ id: '/app/main.js', code })?.code).toBe(expected);
      expect(transform({ id: '/app/main.tsx', code })?.code).toBe(expected);
    });
  });

  describe('exclude.functionNames', () => {
    it('should leave the functions in Lodash without a report', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ exclude: { functionNames: ['cloneDeep'] }, report });

      const output = transform({
        id: '/app/main.js',
        code: `import { cloneDeep, map } from 'lodash';\ncloneDeep(map([]));`,
      });
      const { keptLodash } = report.getModule('/app/main.js')!;

      expect(output?.code).toBe(
        `import map from 'es-toolkit/compat/map'; import { cloneDeep } from 'lodash';\ncloneDeep(map([]));`
      );
      expect(keptLodash).toEqual([]);
    });

    it('should apply to every way to import a function', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ exclude: { functionNames: ['cloneDeep'] }, report });

      const code =
        `import _ from 'lodash';\nimport a from 'lodash/cloneDeep';\nimport b from 'lodash.clonedeep';\n` +
        `const { cloneDeep } = require('lodash');\n_.cloneDeep(_.map([]));`;

      expect(transform({ id: '/app/main.js', code })).toBeNull();
      expect(report.getModule('/app/main.js')?.keptLodash).toEqual([]);
    });
  });

  describe('source maps', () => {
    it('should include the original file', () => {
      const transform = createLodashTransformer();

      const code = `import _ from 'lodash';\n_.map([]);`;
      const map = transform({ id: '/app/main.js', code })!.map;

      expect(map.sources).toEqual(['/app/main.js']);
      expect(map.sourcesContent).toEqual([code]);
    });
  });

  describe('include and exclude', () => {
    it('should replace Lodash in dependencies', () => {
      const transform = createLodashTransformer();

      expect(
        transform({ id: '/app/node_modules/recharts/index.js', code: `import { map } from 'lodash';` })?.code
      ).toBe(`import map from 'es-toolkit/compat/map';`);
      expect(
        transform({ id: '/app/node_modules/lodash-tools/index.js', code: `import { map } from 'lodash';` })?.code
      ).toBe(`import map from 'es-toolkit/compat/map';`);
    });

    it('should not touch Lodash and es-toolkit themselves', () => {
      const code = `import { map } from 'lodash';`;
      const transform = createLodashTransformer();

      expect(transform({ id: '/app/node_modules/lodash/index.js', code })).toBeNull();
      expect(transform({ id: '/app/node_modules/lodash-es/index.js', code })).toBeNull();
      expect(transform({ id: '/app/node_modules/lodash.merge/index.js', code })).toBeNull();
      expect(transform({ id: '/app/node_modules/es-toolkit/dist/index.js', code })).toBeNull();
      expect(transform({ id: '/app/node_modules/.pnpm/lodash@4/node_modules/lodash/a.js', code })).toBeNull();
    });

    it('should not touch files outside of `include.files`, and in `exclude.files`', () => {
      const code = `import { map } from 'lodash';`;

      expect(createLodashTransformer({ include: { files: [/other/] } })({ id: '/app/main.js', code })).toBeNull();
      expect(createLodashTransformer({ exclude: { files: [/main/] } })({ id: '/app/main.js', code })).toBeNull();
      expect(createLodashTransformer({ include: { files: [/main/] } })({ id: '/app/main.js', code })?.code).toBe(
        `import map from 'es-toolkit/compat/map';`
      );
    });
  });
});
