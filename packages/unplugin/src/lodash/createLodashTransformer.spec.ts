import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { Fixture } from '@fixture-kit/core';
import { createLodashTransformer } from './createLodashTransformer.ts';
import { LodashReport } from './LodashReport.ts';

describe('createLodashTransformer', () => {
  describe('named imports from Lodash', () => {
    it('should move each function of `lodash` to its subpath', () => {
      const transform = createLodashTransformer();
      const code = `import { isEqual, get as g } from 'lodash';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import isEqual from 'es-toolkit/compat/isEqual'; import g from 'es-toolkit/compat/get';`
      );
    });

    it('should move each function of `lodash-es` to its subpath', () => {
      const transform = createLodashTransformer();
      const code = `import { isEqual, get as g } from "lodash-es"`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import isEqual from 'es-toolkit/compat/isEqual'; import g from 'es-toolkit/compat/get';`
      );
    });

    it('should leave only the unsupported functions in Lodash, and report them', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import { sortedUniq, uniq } from 'lodash';\nsortedUniq(uniq([1]));`;

      const output = transform({ id: '/app/main.js', code });
      const { keptLodash } = report.getModule('/app/main.js')!;

      expect(output?.code).toBe(
        `import uniq from 'es-toolkit/compat/uniq'; import { sortedUniq } from 'lodash';\nsortedUniq(uniq([1]));`
      );
      expect(keptLodash).toEqual(['sortedUniq']);
    });

    it('should not touch a declaration without supported functions', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import { chain, tap as t } from 'lodash'; chain(1); t(1);`;

      const output = transform({ id: '/app/main.js', code });
      const { keptLodash } = report.getModule('/app/main.js')!;

      expect(output).toBeNull();
      expect(keptLodash).toEqual(['chain', 'tap']);
    });

    it('should map functions without a subpath to the function they are an alias of', () => {
      const transform = createLodashTransformer();
      const code = `import { entries, entriesIn } from 'lodash';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import entries from 'es-toolkit/compat/toPairs'; import entriesIn from 'es-toolkit/compat/toPairsIn';`
      );
    });

    it('should read multi-line imports, comments, and string names', () => {
      const transform = createLodashTransformer();
      const code = `import {\n  isEqual, // compare\n  'get' as g,\n} from 'lodash';\nfoo();`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import isEqual from 'es-toolkit/compat/isEqual'; import g from 'es-toolkit/compat/get';\nfoo();`
      );
    });

    it('should rewrite a default import next to named imports', () => {
      const transform = createLodashTransformer();
      const code = `import _, { uniq } from 'lodash';\n_.map(uniq([1]));`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import __esToolkit_map from 'es-toolkit/compat/map'; import uniq from 'es-toolkit/compat/uniq';\n__esToolkit_map(uniq([1]));`
      );
    });

    it('should keep a default import that needs Lodash next to named imports', () => {
      const transform = createLodashTransformer();
      const code = `import _, { uniq } from 'lodash';\n_.chain(uniq([1]));`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import uniq from 'es-toolkit/compat/uniq'; import _ from 'lodash';\n_.chain(uniq([1]));`
      );
    });

    it('should not touch text that only looks like an import', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `// import { isEqual } from 'lodash';\nconst text = "import _ from 'lodash'";`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')?.keptLodash).toEqual([]);
    });

    it('should keep offsets right after non-ASCII characters', () => {
      const transform = createLodashTransformer();
      const code = `const text = '한글 😀';\nimport _ from 'lodash';\n_.map([text]);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `const text = '한글 😀';\nimport __esToolkit_map from 'es-toolkit/compat/map';\n__esToolkit_map([text]);`
      );
    });
  });

  describe('the `_` object', () => {
    it('should rewrite member access of a default import', () => {
      const transform = createLodashTransformer();
      const code = `import _ from 'lodash';\n_.isEqual(1, 2); _.isEqual(3, 4); _.get({}, 'a');`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import __esToolkit_isEqual from 'es-toolkit/compat/isEqual'; import __esToolkit_get from 'es-toolkit/compat/get';\n` +
          `__esToolkit_isEqual(1, 2); __esToolkit_isEqual(3, 4); __esToolkit_get({}, 'a');`
      );
    });

    it('should rewrite member access of a namespace import', () => {
      const transform = createLodashTransformer();
      const code = `import * as L from 'lodash-es';\nL.chunk([1], 1);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import __esToolkit_chunk from 'es-toolkit/compat/chunk';\n__esToolkit_chunk([1], 1);`);
    });

    it('should rewrite `default` imported by name', () => {
      const transform = createLodashTransformer();
      const code = `import { default as _ } from 'lodash';\n_.chunk([1], 1);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import __esToolkit_chunk from 'es-toolkit/compat/chunk';\n__esToolkit_chunk([1], 1);`);
    });

    it('should rewrite string access, optional access, and nested members', () => {
      const transform = createLodashTransformer();
      const code = `import _ from 'lodash';\n_['map']([1]); _?.map?.([1]); _.memoize.Cache; [1].map(_.identity);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import __esToolkit_map from 'es-toolkit/compat/map'; import __esToolkit_memoize from 'es-toolkit/compat/memoize'; import __esToolkit_identity from 'es-toolkit/compat/identity';\n` +
          `__esToolkit_map([1]); __esToolkit_map?.([1]); __esToolkit_memoize.Cache; [1].map(__esToolkit_identity);`
      );
    });

    it('should add a suffix when the generated name is taken', () => {
      const transform = createLodashTransformer();
      const code = `import _ from 'lodash';\nconst __esToolkit_map = 1;\n_.map([__esToolkit_map]);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import __esToolkit_map_1 from 'es-toolkit/compat/map';\nconst __esToolkit_map = 1;\n__esToolkit_map_1([__esToolkit_map]);`
      );
    });

    it('should share one import between two names for the same library', () => {
      const transform = createLodashTransformer();
      const code = `import _ from 'lodash';\nimport * as L from 'lodash-es';\n_.map([]); L.map([]);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import __esToolkit_map from 'es-toolkit/compat/map';\n;\n__esToolkit_map([]); __esToolkit_map([]);`
      );
    });

    it('should remove an import that is not used', () => {
      const transform = createLodashTransformer();
      const code = `foo()\nimport _ from 'lodash'\n(bar)()`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`foo()\n;\n(bar)()`);
    });
  });

  describe('scopes', () => {
    it('should not mix up `_` with a parameter or a variable of the same name', () => {
      const transform = createLodashTransformer();
      const code =
        `import _ from 'lodash';\n` +
        `_.map([1], _ => _.name);\n` +
        `function a(_) { return _(1); }\n` +
        `function b() { { let _ = {}; _.chain; } return _.get({}, 'a'); }\n` +
        `try {} catch (_) { _.chain(); }\n` +
        `for (const _ of []) { _(); }\n` +
        `const c = function _() { return _.chain; };\n` +
        `const d = class _ { static x = _.chain; };\n` +
        `const e = ({ _ }, [f = _]) => _.chain;`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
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
      const code = `import _ from 'lodash';\nfunction f() { _.chain; if (1) { var _ = {}; } }\n_.map([]);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import __esToolkit_map from 'es-toolkit/compat/map';\nfunction f() { _.chain; if (1) { var _ = {}; } }\n__esToolkit_map([]);`
      );
    });

    it('should read the outer variable in a default parameter', () => {
      const transform = createLodashTransformer();
      const code = `import _ from 'lodash';\nfunction f(a = _.noop) { var _ = 1; return _; }`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import __esToolkit_noop from 'es-toolkit/compat/noop';\nfunction f(a = __esToolkit_noop) { var _ = 1; return _; }`
      );
    });

    it('should ignore property names, labels, and object keys', () => {
      const transform = createLodashTransformer();
      const code = `import _ from 'lodash';\n_: for (;;) { break _; }\nx._; ({ _: 1 }); class A { _() {} _ = _.noop; }`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import __esToolkit_noop from 'es-toolkit/compat/noop';\n_: for (;;) { break _; }\nx._; ({ _: 1 }); class A { _() {} _ = __esToolkit_noop; }`
      );
    });
  });

  describe('`_` as a placeholder', () => {
    it('should replace the placeholder of `partial`', () => {
      const transform = createLodashTransformer();
      const code = `import _ from 'lodash';\n_.partial(f, _, 2);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import __esToolkit_partial from 'es-toolkit/compat/partial';\n__esToolkit_partial(f, __esToolkit_partial.placeholder, 2);`
      );
    });

    it('should replace the placeholder of `partialRight`', () => {
      const transform = createLodashTransformer();
      const code = `import _ from 'lodash';\n_.partialRight(f, _, 2);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import __esToolkit_partialRight from 'es-toolkit/compat/partialRight';\n__esToolkit_partialRight(f, __esToolkit_partialRight.placeholder, 2);`
      );
    });

    it('should replace the placeholder of `bind`', () => {
      const transform = createLodashTransformer();
      const code = `import _ from 'lodash';\n_.bind(f, null, _, 2);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import __esToolkit_bind from 'es-toolkit/compat/bind';\n__esToolkit_bind(f, null, __esToolkit_bind.placeholder, 2);`
      );
    });

    it('should replace the placeholder of `bindKey`', () => {
      const transform = createLodashTransformer();
      const code = `import _ from 'lodash';\n_.bindKey(o, 'f', _, 2);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import __esToolkit_bindKey from 'es-toolkit/compat/bindKey';\n__esToolkit_bindKey(o, 'f', __esToolkit_bindKey.placeholder, 2);`
      );
    });

    it('should replace the placeholder of `curry`', () => {
      const transform = createLodashTransformer();
      const code = `import _ from 'lodash';\n_.curry(f)(_, 2)(1);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import __esToolkit_curry from 'es-toolkit/compat/curry';\n__esToolkit_curry(f)(__esToolkit_curry.placeholder, 2)(1);`
      );
    });

    it('should replace the placeholder of `curryRight`', () => {
      const transform = createLodashTransformer();
      const code = `import _ from 'lodash';\n_.curryRight(f)(1)(_, 2);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import __esToolkit_curryRight from 'es-toolkit/compat/curryRight';\n__esToolkit_curryRight(f)(1)(__esToolkit_curryRight.placeholder, 2);`
      );
    });

    it('should replace the placeholder of a namespace import', () => {
      const transform = createLodashTransformer();
      const code = `import * as _ from 'lodash';\n_.partial(f, _, 2);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import __esToolkit_partial from 'es-toolkit/compat/partial';\n__esToolkit_partial(f, __esToolkit_partial.placeholder, 2);`
      );
    });

    it('should replace the placeholder of a variable from `require`', () => {
      const transform = createLodashTransformer();
      const code = `const _ = require('lodash');\n_.partial(f, _, 2);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `const __esToolkit_partial = require('es-toolkit/compat/partial');\n__esToolkit_partial(f, __esToolkit_partial.placeholder, 2);`
      );
    });

    it('should not take the `this` argument of `bind` for a placeholder', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import _ from 'lodash';\n_.bind(f, _);`;

      const output = transform({ id: '/app/main.js', code });
      const { usesCompatObject } = report.getModule('/app/main.js')!;

      expect(output?.code).toBe(`import _ from 'es-toolkit/compat';\n_.bind(f, _);`);
      expect(usesCompatObject).toBe(true);
    });
  });

  describe('`_` in ways that need Lodash', () => {
    it('should keep Lodash when `_` is called', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import _ from 'lodash';\n_([1]).map(f).value(); _.map([]);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_(…)'], usesCompatObject: false });
    });

    it('should keep Lodash when `_` is called with `new`', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import _ from 'lodash';\nnew _([1]);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_(…)'], usesCompatObject: false });
    });

    it('should keep Lodash when `_` from `require` is called', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `const _ = require('lodash');\n_([1]).map(f).value();`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_(…)'], usesCompatObject: false });
    });

    it('should keep Lodash when `_.chain` is used', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import _ from 'lodash';\n_.chain([1]); _.map([]);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_.chain'], usesCompatObject: false });
    });

    it('should keep Lodash when `_.mixin` is used', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import _ from 'lodash';\n_.mixin({});`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_.mixin'], usesCompatObject: false });
    });

    it('should keep Lodash when `_.VERSION` is used', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import _ from 'lodash';\nconsole.log(_.VERSION);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_.VERSION'], usesCompatObject: false });
    });

    it('should keep Lodash when unsupported members of a namespace import are used', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import * as _ from 'lodash';\n_.tap(1, f); _.thru(1, f);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_.tap', '_.thru'], usesCompatObject: false });
    });

    it('should keep Lodash even if `_` is also used as a value', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import _ from 'lodash';\nfn(_); _.chain([1]);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_.chain'], usesCompatObject: false });
    });

    it('should keep Lodash when an unsupported member is destructured', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import _ from 'lodash';\nconst { chain, map } = _;`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_.chain'], usesCompatObject: false });
    });

    it('should keep Lodash when a member is assigned', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import _ from 'lodash';\n_.map = f;`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_.map = …'], usesCompatObject: false });
    });

    it('should keep Lodash when a member is deleted', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import _ from 'lodash';\ndelete _.map;`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_.map = …'], usesCompatObject: false });
    });

    it('should keep Lodash when `_` is assigned', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `let _ = require('lodash');\n_ = f;`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['_ = …'], usesCompatObject: false });
    });
  });

  describe('`_` as a value', () => {
    it('should use the default object of es-toolkit/compat when `_` is an argument, and leave member access alone', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import _ from 'lodash';\nfn(_); _.isEqual(1, 2);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import _ from 'es-toolkit/compat';\nfn(_); _.isEqual(1, 2);`);
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: true });
    });

    it('should use the default object of es-toolkit/compat for a computed member', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import _ from 'lodash';\n_[name]();`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import _ from 'es-toolkit/compat';\n_[name]();`);
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: true });
    });

    it('should use the default object of es-toolkit/compat when `_` is spread', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import _ from 'lodash';\n({ ..._ });`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import _ from 'es-toolkit/compat';\n({ ..._ });`);
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: true });
    });

    it('should use the default object of es-toolkit/compat when `_` is a shorthand property', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import _ from 'lodash';\n({ _ });`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import _ from 'es-toolkit/compat';\n({ _ });`);
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: true });
    });

    it('should use the default object of es-toolkit/compat when `_` is exported', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import _ from 'lodash';\nexport { _ };`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import _ from 'es-toolkit/compat';\nexport { _ };`);
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: true });
    });

    it('should use the default object of es-toolkit/compat when `_` is destructured', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import _ from 'lodash';\nconst { map } = _;`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import _ from 'es-toolkit/compat';\nconst { map } = _;`);
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: true });
    });

    it('should turn a namespace import into a default import', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import * as _ from 'lodash';\nfn(_);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import _ from 'es-toolkit/compat';\nfn(_);`);
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: true });
    });

    it('should read `default` with `require`', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `const _ = require('lodash');\nfn(_);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`const _ = require('es-toolkit/compat').default;\nfn(_);`);
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: true });
    });

    it('should read `default` with `require` in an exported variable', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `export const _ = require('lodash');`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`export const _ = require('es-toolkit/compat').default;`);
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: true });
    });

    it('should move named imports of the same declaration to subpaths', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import _, { map } from 'lodash';\nfn(_, map);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `import _ from 'es-toolkit/compat'; import map from 'es-toolkit/compat/map';\nfn(_, map);`
      );
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: true });
    });
  });

  describe('modules that hold one Lodash function', () => {
    it('should rewrite `lodash/{function}`', () => {
      const transform = createLodashTransformer();
      const code = `import isEqual from 'lodash/isEqual';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import isEqual from 'es-toolkit/compat/isEqual';`);
    });

    it('should rewrite `lodash/{function}.js`', () => {
      const transform = createLodashTransformer();
      const code = `import isEqual from 'lodash/isEqual.js';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import isEqual from 'es-toolkit/compat/isEqual';`);
    });

    it('should rewrite `lodash-es/{function}`', () => {
      const transform = createLodashTransformer();
      const code = `import isEqual from "lodash-es/isEqual";`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import isEqual from "es-toolkit/compat/isEqual";`);
    });

    it('should rewrite `lodash-es/{function}.js`', () => {
      const transform = createLodashTransformer();
      const code = `import isEqual from 'lodash-es/isEqual.js';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import isEqual from 'es-toolkit/compat/isEqual';`);
    });

    it('should rewrite `default` imported by name from `lodash/{function}`', () => {
      const transform = createLodashTransformer();
      const code = `import { default as eq } from 'lodash/isEqual';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import { default as eq } from 'es-toolkit/compat/isEqual';`);
    });

    it('should rewrite an alias to the function it is an alias of', () => {
      const transform = createLodashTransformer();
      const code = `import toPairs from 'lodash/entries';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import toPairs from 'es-toolkit/compat/toPairs';`);
    });

    it('should rewrite a re-export of `lodash/{function}`', () => {
      const transform = createLodashTransformer();
      const code = `export { default as isEqual } from 'lodash/isEqual';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`export { default as isEqual } from 'es-toolkit/compat/isEqual';`);
    });

    it('should rewrite `lodash.isequal`', () => {
      const transform = createLodashTransformer();
      const code = `import isEqual from 'lodash.isequal';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import isEqual from 'es-toolkit/compat/isEqual';`);
    });

    it('should rewrite `lodash.clonedeep`', () => {
      const transform = createLodashTransformer();
      const code = `import cloneDeep from 'lodash.clonedeep';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import cloneDeep from 'es-toolkit/compat/cloneDeep';`);
    });

    it('should turn a namespace that is used as the function into a default import', () => {
      const transform = createLodashTransformer();
      const code = `import * as debounce from 'lodash/debounce';\ndebounce(f);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import debounce from 'es-toolkit/compat/debounce';\ndebounce(f);`);
    });

    it('should keep a namespace whose `default` is used', () => {
      const transform = createLodashTransformer();
      const code = `import * as ns from 'lodash/debounce';\nns.default(f);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import * as ns from 'es-toolkit/compat/debounce';\nns.default(f);`);
    });

    it('should rewrite a dynamic import of one function', () => {
      const transform = createLodashTransformer();
      const code = `const { default: get } = await import('lodash/get');`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`const { default: get } = await import('es-toolkit/compat/get');`);
    });

    it('should keep names that the subpath does not export', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import partial, { placeholder } from 'lodash/partial';`;

      const output = transform({ id: '/app/main.js', code });
      const { keptLodash } = report.getModule('/app/main.js')!;

      expect(output).toBeNull();
      expect(keptLodash).toEqual(['lodash/partial']);
    });
  });

  describe('require', () => {
    it('should replace the string of `lodash/{function}`', () => {
      const transform = createLodashTransformer();
      const code = `var isEqual = require('lodash/isEqual');`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`var isEqual = require('es-toolkit/compat/isEqual');`);
    });

    it('should replace the string of `lodash.{function}` inside another call', () => {
      const transform = createLodashTransformer();
      const code = `function f() { return interop(require("lodash.isequal")).default(1, 2); }`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`function f() { return interop(require("es-toolkit/compat/isEqual")).default(1, 2); }`);
    });

    it('should require each destructured function on its own', () => {
      const transform = createLodashTransformer();
      const code = `const { isEqual, get: read } = require('lodash');`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `const isEqual = require('es-toolkit/compat/isEqual'), read = require('es-toolkit/compat/get');`
      );
    });

    it('should keep the variables next to a destructured `require`', () => {
      const transform = createLodashTransformer();
      const code = `function f() { var a = 1, { map } = require('lodash'), b = 2; }`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`function f() { var a = 1, map = require('es-toolkit/compat/map'), b = 2; }`);
    });

    it('should leave unsupported functions in Lodash', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `const { sortedUniq, uniq } = require('lodash');`;

      const output = transform({ id: '/app/main.js', code });
      const { keptLodash } = report.getModule('/app/main.js')!;

      expect(output?.code).toBe(`const uniq = require('es-toolkit/compat/uniq'), { sortedUniq } = require('lodash');`);
      expect(keptLodash).toEqual(['sortedUniq']);
    });

    it('should keep a pattern with rest or computed names', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `const { map, ...rest } = require('lodash');`;

      const output = transform({ id: '/app/main.js', code });
      const { keptLodash } = report.getModule('/app/main.js')!;

      expect(output).toBeNull();
      expect(keptLodash).toEqual([`{ map, ...rest } = require('lodash')`]);
    });

    it('should rewrite `_` like an import', () => {
      const transform = createLodashTransformer();
      const code = `const _ = require('lodash');\n_.map(_.get({}, 'a'));`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `const __esToolkit_map = require('es-toolkit/compat/map'), __esToolkit_get = require('es-toolkit/compat/get');\n` +
          `__esToolkit_map(__esToolkit_get({}, 'a'));`
      );
    });

    it('should keep the variables next to `_`', () => {
      const transform = createLodashTransformer();
      const code = `var a = 1, _ = require('lodash'), b = _.now();`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `var a = 1, __esToolkit_now = require('es-toolkit/compat/now'), b = __esToolkit_now();`
      );
    });

    it('should rewrite code compiled by TypeScript', () => {
      const transform = createLodashTransformer();
      const code = `var lodash_1 = require("lodash");\n(0, lodash_1.isEqual)(1, 2);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `var __esToolkit_isEqual = require('es-toolkit/compat/isEqual');\n(0, __esToolkit_isEqual)(1, 2);`
      );
    });

    it('should give each variable its own names', () => {
      const transform = createLodashTransformer();
      const code = `function f() { var _ = require('lodash'); return _.map; }\nfunction g() { var _ = require('lodash'); return _.map; }`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `function f() { var __esToolkit_map = require('es-toolkit/compat/map'); return __esToolkit_map; }\n` +
          `function g() { var __esToolkit_map_1 = require('es-toolkit/compat/map'); return __esToolkit_map_1; }`
      );
    });

    it('should remove a variable that is not used', () => {
      const transform = createLodashTransformer();
      const code = `var _ = require('lodash');\nfoo();`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`;\nfoo();`);
    });

    it('should set a variable that is not used to `undefined` next to other variables', () => {
      const transform = createLodashTransformer();
      const code = `var a = 1, _ = require('lodash');`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`var a = 1, _ = undefined;`);
    });

    it('should rewrite a member of the call', () => {
      const transform = createLodashTransformer();
      const code = `module.exports = require('lodash').isEqual;`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`module.exports = require('es-toolkit/compat/isEqual');`);
    });

    it('should keep `require` in a place where the use of Lodash is unknown', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `module.exports = factory(require('lodash'));`;

      const output = transform({ id: '/app/main.js', code });
      const { keptLodash } = report.getModule('/app/main.js')!;

      expect(output).toBeNull();
      expect(keptLodash).toEqual([`require('lodash')`]);
    });

    it('should ignore a local function named `require`', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `(function (require, module) { require('lodash/isEqual'); })(a, b);`;

      const output = transform({ id: '/app/main.js', code });
      const { keptLodash } = report.getModule('/app/main.js')!;

      expect(output).toBeNull();
      expect(keptLodash).toEqual([]);
    });

    it('should parse a CommonJS file that returns at the top level', () => {
      const transform = createLodashTransformer();
      const code = `if (x) return;\nrequire('lodash/map');`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`if (x) return;\nrequire('es-toolkit/compat/map');`);
    });
  });

  describe('re-exports', () => {
    it('should move a function to its subpath', () => {
      const transform = createLodashTransformer();
      const code = `export { isEqual } from 'lodash';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`export { default as isEqual } from 'es-toolkit/compat/isEqual';`);
    });

    it('should move each renamed function to its subpath', () => {
      const transform = createLodashTransformer();
      const code = `export { isEqual as eq, get as default } from 'lodash';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(
        `export { default as eq } from 'es-toolkit/compat/isEqual'; export { default } from 'es-toolkit/compat/get';`
      );
    });

    it('should leave unsupported functions in Lodash', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `export { chain, map } from 'lodash';`;

      const output = transform({ id: '/app/main.js', code });
      const { keptLodash } = report.getModule('/app/main.js')!;

      expect(output?.code).toBe(
        `export { default as map } from 'es-toolkit/compat/map'; export { chain } from 'lodash';`
      );
      expect(keptLodash).toEqual(['chain']);
    });

    it('should treat a re-exported `_` as a value', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `export { default as _ } from 'lodash';`;

      const output = transform({ id: '/app/main.js', code });
      const { usesCompatObject } = report.getModule('/app/main.js')!;

      expect(output?.code).toBe(`export { default as _ } from 'es-toolkit/compat';`);
      expect(usesCompatObject).toBe(true);
    });
  });

  describe('code that stays in Lodash with a report', () => {
    it('should keep `export *`', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `export * from 'lodash';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({
        keptLodash: [`export * from 'lodash'`],
        usesCompatObject: false,
      });
    });

    it('should keep `export * as`', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `export * as _ from 'lodash';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({
        keptLodash: [`export * as _ from 'lodash'`],
        usesCompatObject: false,
      });
    });

    it('should keep a dynamic import', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `const _ = await import('lodash');`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [`import('lodash')`], usesCompatObject: false });
    });

    it('should keep `require` of a variable', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `const name = 'lodash'; require(name);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [`require(name)`], usesCompatObject: false });
    });

    it('should keep `require` of a template literal', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = 'require(`lodash/${name}`);';

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({
        keptLodash: ['require(`lodash/${name}`)'],
        usesCompatObject: false,
      });
    });

    it('should not report `require` of a name that has nothing to do with Lodash', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `const text = 'lodash'; const name = './a'; require(name); require(other);`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: false });
    });

    it('should keep `lodash/fp`', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import fp from 'lodash/fp';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['lodash/fp'], usesCompatObject: false });
    });

    it('should keep `lodash/fp/{function}`', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import map from 'lodash/fp/map';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['lodash/fp/map'], usesCompatObject: false });
    });

    it('should keep an internal module', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `const baseGet = require('lodash/_baseGet');`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['lodash/_baseGet'], usesCompatObject: false });
    });

    it('should keep an unsupported function of `lodash/{function}`', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import chain from 'lodash/chain';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['lodash/chain'], usesCompatObject: false });
    });

    it('should keep an unsupported function of `lodash.{function}`', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import sortedUniq from 'lodash.sorteduniq';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: ['lodash.sorteduniq'], usesCompatObject: false });
    });

    it('should not touch packages with similar names', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import a from 'lodash-webpack-plugin'; import b from './lodash'; import c from 'lodashes';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({ keptLodash: [], usesCompatObject: false });
    });

    it('should report a file that cannot be parsed', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import _ from 'lodash'; const x: number = 1;`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
      expect(report.getModule('/app/main.js')).toEqual({
        keptLodash: ['(the file could not be parsed)'],
        usesCompatObject: false,
      });
    });

    it('should report a component that is not compiled yet', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `<script>import _ from 'lodash'</script>`;

      transform({ id: '/app/App.vue', code });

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

      const output = transform({ id, code });

      expect(output).toBeNull();
      expect(report.getModule(id)?.keptLodash).toEqual([]);
    });

    it('should leave type specifiers in a type-only import', () => {
      const transform = createLodashTransformer();
      const code = `import { debounce, type DebouncedFunc } from 'lodash';`;

      const output = transform({ id, code });

      expect(output?.code).toBe(
        `import debounce from 'es-toolkit/compat/debounce'; import type { DebouncedFunc } from 'lodash';`
      );
    });

    it('should not report names that are only used as types', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import { debounce, DebouncedFunc } from 'lodash';\nconst f: DebouncedFunc<any> = debounce(g);`;

      const output = transform({ id, code });
      const { keptLodash } = report.getModule(id)!;

      expect(output?.code).toBe(
        `import debounce from 'es-toolkit/compat/debounce'; import type { DebouncedFunc } from 'lodash';\nconst f: DebouncedFunc<any> = debounce(g);`
      );
      expect(keptLodash).toEqual([]);
    });

    it('should ignore types when it looks at how `_` is used', () => {
      const transform = createLodashTransformer();
      const code = `import _ from 'lodash';\nlet a: _.Dictionary<string>, b: typeof _;\n_.map(a as _.List<any>);`;

      const output = transform({ id, code });

      expect(output?.code).toBe(
        `import __esToolkit_map from 'es-toolkit/compat/map';\nlet a: _.Dictionary<string>, b: typeof _;\n__esToolkit_map(a as _.List<any>);`
      );
    });

    it('should see through type assertions', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import _ from 'lodash';\n(_ as any).partial(f, _ as any, 2); _!.map([]);`;

      const output = transform({ id, code });

      expect(output?.code).toBe(
        `import __esToolkit_partial from 'es-toolkit/compat/partial'; import __esToolkit_map from 'es-toolkit/compat/map';\n` +
          `__esToolkit_partial(f, __esToolkit_partial.placeholder, 2); __esToolkit_map([]);`
      );
    });

    it('should report unsupported members behind type assertions', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import _ from 'lodash';\n(_ as any).chain([1]);`;

      transform({ id, code });

      expect(report.getModule(id)?.keptLodash).toEqual(['_.chain']);
    });

    it('should keep a namespace import of one function when `default` is accessed through type assertions', () => {
      const transform = createLodashTransformer();

      const asCode = `import * as debounce from 'lodash/debounce';\n(debounce as any).default(f);`;
      expect(transform({ id, code: asCode })?.code).toBe(
        `import * as debounce from 'es-toolkit/compat/debounce';\n(debounce as any).default(f);`
      );

      const nonNullCode = `import * as debounce from 'lodash/debounce';\ndebounce!.default(f);`;
      expect(transform({ id, code: nonNullCode })?.code).toBe(
        `import * as debounce from 'es-toolkit/compat/debounce';\ndebounce!.default(f);`
      );

      const satisfiesCode = `import * as debounce from 'lodash/debounce';\n(debounce satisfies any).default(f);`;
      expect(transform({ id, code: satisfiesCode })?.code).toBe(
        `import * as debounce from 'es-toolkit/compat/debounce';\n(debounce satisfies any).default(f);`
      );

      const angleBracketCode = `import * as debounce from 'lodash/debounce';\n(<any>debounce).default(f);`;
      expect(transform({ id, code: angleBracketCode })?.code).toBe(
        `import * as debounce from 'es-toolkit/compat/debounce';\n(<any>debounce).default(f);`
      );

      const nestedCode = `import * as debounce from 'lodash/debounce';\n((debounce as unknown) as any)!.default(f);`;
      expect(transform({ id, code: nestedCode })?.code).toBe(
        `import * as debounce from 'es-toolkit/compat/debounce';\n((debounce as unknown) as any)!.default(f);`
      );

      const instantiationCode = `import * as debounce from 'lodash/debounce';\n((debounce as any)<number>).default(f);`;
      expect(transform({ id, code: instantiationCode })?.code).toBe(
        `import * as debounce from 'es-toolkit/compat/debounce';\n((debounce as any)<number>).default(f);`
      );

      const wrappedInstantiationCode = `import * as debounce from 'lodash/debounce';\n((debounce<number>) as any).default(f);`;
      expect(transform({ id, code: wrappedInstantiationCode })?.code).toBe(
        `import * as debounce from 'es-toolkit/compat/debounce';\n((debounce<number>) as any).default(f);`
      );
    });

    it('should keep Lodash when a namespace import mixes `default` access behind type assertions with direct calls', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import * as debounce from 'lodash/debounce';\n(debounce as any).default(f); debounce(g);`;

      const output = transform({ id, code });

      expect(output).toBeNull();
      expect(report.getModule(id)?.keptLodash).toEqual(['lodash/debounce']);
    });

    it('should keep Lodash when `default` on a namespace import is written or deleted behind type assertions', () => {
      const writeAndReadReport = new LodashReport();
      const writeAndRead = createLodashTransformer({ report: writeAndReadReport })({
        id,
        code: `import * as debounce from 'lodash/debounce';\n(debounce as any).default = mockFn;\ndebounce.default(f);`,
      });
      expect(writeAndRead).toBeNull();
      expect(writeAndReadReport.getModule(id)?.keptLodash).toEqual(['lodash/debounce']);

      const deleteAndReadReport = new LodashReport();
      const deleteAndRead = createLodashTransformer({ report: deleteAndReadReport })({
        id,
        code: `import * as debounce from 'lodash/debounce';\ndelete (debounce as any).default;\ndebounce.default(f);`,
      });
      expect(deleteAndRead).toBeNull();
      expect(deleteAndReadReport.getModule(id)?.keptLodash).toEqual(['lodash/debounce']);

      const writeOnlyReport = new LodashReport();
      const writeOnly = createLodashTransformer({ report: writeOnlyReport })({
        id,
        code: `import * as debounce from 'lodash/debounce';\n(debounce as any).default = mockFn;`,
      });
      expect(writeOnly).toBeNull();
      expect(writeOnlyReport.getModule(id)?.keptLodash).toEqual(['lodash/debounce']);

      const deleteOnlyReport = new LodashReport();
      const deleteOnly = createLodashTransformer({ report: deleteOnlyReport })({
        id,
        code: `import * as debounce from 'lodash/debounce';\ndelete (debounce as any).default;`,
      });
      expect(deleteOnly).toBeNull();
      expect(deleteOnlyReport.getModule(id)?.keptLodash).toEqual(['lodash/debounce']);
    });

    it('should rewrite `import = require()` of one function', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import isEqual = require('lodash/isEqual');`;

      const output = transform({ id: '/app/main.cts', code });

      expect(output?.code).toBe(`import isEqual = require('es-toolkit/compat/isEqual');`);
    });

    it('should keep `import = require()` of all of Lodash', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const code = `import _ = require('lodash');`;

      transform({ id: '/app/main.cts', code });

      expect(report.getModule('/app/main.cts')?.keptLodash).toEqual([`import = require('lodash')`]);
    });

    it('should parse JSX in a `.js` file', () => {
      const transform = createLodashTransformer();
      const code = `import _ from 'lodash';\nexport default () => <a b={_.noop}>{_.map([])}</a>;`;
      const expected = `import __esToolkit_noop from 'es-toolkit/compat/noop'; import __esToolkit_map from 'es-toolkit/compat/map';\nexport default () => <a b={__esToolkit_noop}>{__esToolkit_map([])}</a>;`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(expected);
    });

    it('should parse JSX in a `.tsx` file', () => {
      const transform = createLodashTransformer();
      const code = `import _ from 'lodash';\nexport default () => <a b={_.noop}>{_.map([])}</a>;`;
      const expected = `import __esToolkit_noop from 'es-toolkit/compat/noop'; import __esToolkit_map from 'es-toolkit/compat/map';\nexport default () => <a b={__esToolkit_noop}>{__esToolkit_map([])}</a>;`;

      const output = transform({ id: '/app/main.tsx', code });

      expect(output?.code).toBe(expected);
    });
  });

  describe('exclude.functionNames', () => {
    it('should leave the functions in Lodash without a report', () => {
      const report = new LodashReport();
      const transform = createLodashTransformer({ exclude: { functionNames: ['cloneDeep'] }, report });
      const code = `import { cloneDeep, map } from 'lodash';\ncloneDeep(map([]));`;

      const output = transform({ id: '/app/main.js', code });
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

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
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
    it('should replace Lodash in a dependency', () => {
      const transform = createLodashTransformer();
      const code = `import { map } from 'lodash';`;

      const output = transform({ id: '/app/node_modules/recharts/index.js', code });

      expect(output?.code).toBe(`import map from 'es-toolkit/compat/map';`);
    });

    it('should replace Lodash in a dependency whose name starts with `lodash`', () => {
      const transform = createLodashTransformer();
      const code = `import { map } from 'lodash';`;

      const output = transform({ id: '/app/node_modules/lodash-tools/index.js', code });

      expect(output?.code).toBe(`import map from 'es-toolkit/compat/map';`);
    });

    it('should not touch `lodash` itself', () => {
      const transform = createLodashTransformer();
      const code = `import { map } from 'lodash';`;

      const output = transform({ id: '/app/node_modules/lodash/index.js', code });

      expect(output).toBeNull();
    });

    it('should not touch `lodash-es` itself', () => {
      const transform = createLodashTransformer();
      const code = `import { map } from 'lodash';`;

      const output = transform({ id: '/app/node_modules/lodash-es/index.js', code });

      expect(output).toBeNull();
    });

    it('should not touch `lodash.{function}` itself', () => {
      const transform = createLodashTransformer();
      const code = `import { map } from 'lodash';`;

      const output = transform({ id: '/app/node_modules/lodash.merge/index.js', code });

      expect(output).toBeNull();
    });

    it('should not touch es-toolkit itself', () => {
      const transform = createLodashTransformer();
      const code = `import { map } from 'lodash';`;

      const output = transform({ id: '/app/node_modules/es-toolkit/dist/index.js', code });

      expect(output).toBeNull();
    });

    it('should not touch `lodash` itself in the directory of pnpm', () => {
      const transform = createLodashTransformer();
      const code = `import { map } from 'lodash';`;

      const output = transform({ id: '/app/node_modules/.pnpm/lodash@4/node_modules/lodash/a.js', code });

      expect(output).toBeNull();
    });

    it('should leave Lodash in a dependency that has its own version of es-toolkit, and report it', async () => {
      await using fixture = await Fixture.create({
        node_modules: {
          recharts: {
            'index.js': '',
            node_modules: {
              'es-toolkit': {
                'package.json': JSON.stringify({ name: 'es-toolkit', version: '1.30.0', main: 'index.js' }),
                'index.js': '',
              },
            },
          },
        },
      });

      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const id = path.join(fixture.root, 'node_modules/recharts/index.js');

      const output = transform({ id, code: `import { map } from 'lodash';` });

      expect(output).toBeNull();
      expect(report.getModule(id)).toEqual({
        keptLodash: ['(the package has its own version of es-toolkit)'],
        usesCompatObject: false,
      });
    });

    it('should not report a dependency that has its own version of es-toolkit, but does not use Lodash', async () => {
      await using fixture = await Fixture.create({
        node_modules: {
          recharts: {
            'index.js': '',
            node_modules: {
              'es-toolkit': {
                'package.json': JSON.stringify({ name: 'es-toolkit', version: '1.30.0', main: 'index.js' }),
                'index.js': '',
              },
            },
          },
        },
      });

      const report = new LodashReport();
      const transform = createLodashTransformer({ report });
      const id = path.join(fixture.root, 'node_modules/recharts/index.js');

      const output = transform({ id, code: `import { map } from 'es-toolkit/compat';` });

      expect(output).toBeNull();
      expect(report.getModule(id)).toEqual({ keptLodash: [], usesCompatObject: false });
    });

    it('should not touch files outside of `include.files`', () => {
      const transform = createLodashTransformer({ include: { files: [/other/] } });
      const code = `import { map } from 'lodash';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
    });

    it('should not touch files in `exclude.files`', () => {
      const transform = createLodashTransformer({ exclude: { files: [/main/] } });
      const code = `import { map } from 'lodash';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output).toBeNull();
    });

    it('should replace Lodash in files that `include.files` matches', () => {
      const transform = createLodashTransformer({ include: { files: [/main/] } });
      const code = `import { map } from 'lodash';`;

      const output = transform({ id: '/app/main.js', code });

      expect(output?.code).toBe(`import map from 'es-toolkit/compat/map';`);
    });
  });
});
