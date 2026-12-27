import { describe, expect, it } from 'vitest';
import { transformModule } from './transformModule.ts';
import type { TransformOptions } from './types/TransformOptions.ts';
import { loadManifest } from '../manifest/loadManifest.ts';

const OPTIONS: TransformOptions = {
  manifest: loadManifest(),
  lodash: true,
  subpathImports: true,
  excludeFunctions: new Set(),
};

describe('transformModule with Lodash', () => {
  describe('named imports from Lodash', () => {
    it('should move each function to its subpath', () => {
      expect(transformModule(`import { isEqual, get as g } from 'lodash';`, '/app/main.js', OPTIONS).output?.code).toBe(
        `import isEqual from 'es-toolkit/compat/isEqual'; import g from 'es-toolkit/compat/get';`
      );
      expect(
        transformModule(`import { isEqual, get as g } from "lodash-es"`, '/app/main.js', OPTIONS).output?.code
      ).toBe(`import isEqual from 'es-toolkit/compat/isEqual'; import g from 'es-toolkit/compat/get';`);
    });

    it('should leave only the unsupported functions in Lodash, and report them', () => {
      const { output, keptLodash } = transformModule(
        `import { sortedUniq, uniq } from 'lodash';\nsortedUniq(uniq([1]));`,
        '/app/main.js',
        OPTIONS
      );

      expect(output?.code).toBe(
        `import uniq from 'es-toolkit/compat/uniq'; import { sortedUniq } from 'lodash';\nsortedUniq(uniq([1]));`
      );
      expect(keptLodash).toEqual(['sortedUniq']);
    });

    it('should not touch a declaration without supported functions', () => {
      const { output, keptLodash } = transformModule(
        `import { chain, tap as t } from 'lodash'; chain(1); t(1);`,
        '/app/main.js',
        OPTIONS
      );

      expect(output).toBeNull();
      expect(keptLodash).toEqual(['chain', 'tap']);
    });

    it('should map functions without a subpath to the function they are an alias of', () => {
      expect(
        transformModule(`import { entries, entriesIn } from 'lodash';`, '/app/main.js', OPTIONS).output?.code
      ).toBe(`import entries from 'es-toolkit/compat/toPairs'; import entriesIn from 'es-toolkit/compat/toPairsIn';`);
    });

    it('should read multi-line imports, comments, and string names', () => {
      expect(
        transformModule(
          `import {\n  isEqual, // compare\n  'get' as g,\n} from 'lodash';\nfoo();`,
          '/app/main.js',
          OPTIONS
        ).output?.code
      ).toBe(`import isEqual from 'es-toolkit/compat/isEqual'; import g from 'es-toolkit/compat/get';\nfoo();`);
    });

    it('should handle a default import next to named imports', () => {
      expect(
        transformModule(`import _, { uniq } from 'lodash';\n_.map(uniq([1]));`, '/app/main.js', OPTIONS).output?.code
      ).toBe(
        `import __esToolkit_map from 'es-toolkit/compat/map'; import uniq from 'es-toolkit/compat/uniq';\n__esToolkit_map(uniq([1]));`
      );
      expect(
        transformModule(`import _, { uniq } from 'lodash';\n_.chain(uniq([1]));`, '/app/main.js', OPTIONS).output?.code
      ).toBe(`import uniq from 'es-toolkit/compat/uniq'; import _ from 'lodash';\n_.chain(uniq([1]));`);
    });

    it('should not touch text that only looks like an import', () => {
      const code = `// import { isEqual } from 'lodash';\nconst text = "import _ from 'lodash'";`;

      expect(transformModule(code, '/app/main.js', OPTIONS).output).toBeNull();
      expect(transformModule(code, '/app/main.js', OPTIONS).keptLodash).toEqual([]);
    });

    it('should keep offsets right after non-ASCII characters', () => {
      expect(
        transformModule(`const text = '한글 😀';\nimport _ from 'lodash';\n_.map([text]);`, '/app/main.js', OPTIONS)
          .output?.code
      ).toBe(`const text = '한글 😀';\nimport __esToolkit_map from 'es-toolkit/compat/map';\n__esToolkit_map([text]);`);
    });
  });

  describe('the `_` object', () => {
    it('should rewrite member access of a default import', () => {
      expect(
        transformModule(
          `import _ from 'lodash';\n_.isEqual(1, 2); _.isEqual(3, 4); _.get({}, 'a');`,
          '/app/main.js',
          OPTIONS
        ).output?.code
      ).toBe(
        `import __esToolkit_isEqual from 'es-toolkit/compat/isEqual'; import __esToolkit_get from 'es-toolkit/compat/get';\n` +
          `__esToolkit_isEqual(1, 2); __esToolkit_isEqual(3, 4); __esToolkit_get({}, 'a');`
      );
    });

    it('should rewrite member access of a namespace import', () => {
      expect(
        transformModule(`import * as L from 'lodash-es';\nL.chunk([1], 1);`, '/app/main.js', OPTIONS).output?.code
      ).toBe(`import __esToolkit_chunk from 'es-toolkit/compat/chunk';\n__esToolkit_chunk([1], 1);`);
    });

    it('should rewrite `default` imported by name', () => {
      expect(
        transformModule(`import { default as _ } from 'lodash';\n_.chunk([1], 1);`, '/app/main.js', OPTIONS).output
          ?.code
      ).toBe(`import __esToolkit_chunk from 'es-toolkit/compat/chunk';\n__esToolkit_chunk([1], 1);`);
    });

    it('should rewrite string access, optional access, and nested members', () => {
      expect(
        transformModule(
          `import _ from 'lodash';\n_['map']([1]); _?.map?.([1]); _.memoize.Cache; [1].map(_.identity);`,
          '/app/main.js',
          OPTIONS
        ).output?.code
      ).toBe(
        `import __esToolkit_map from 'es-toolkit/compat/map'; import __esToolkit_memoize from 'es-toolkit/compat/memoize'; import __esToolkit_identity from 'es-toolkit/compat/identity';\n` +
          `__esToolkit_map([1]); __esToolkit_map?.([1]); __esToolkit_memoize.Cache; [1].map(__esToolkit_identity);`
      );
    });

    it('should add a suffix when the generated name is taken', () => {
      expect(
        transformModule(
          `import _ from 'lodash';\nconst __esToolkit_map = 1;\n_.map([__esToolkit_map]);`,
          '/app/main.js',
          OPTIONS
        ).output?.code
      ).toBe(
        `import __esToolkit_map_1 from 'es-toolkit/compat/map';\nconst __esToolkit_map = 1;\n__esToolkit_map_1([__esToolkit_map]);`
      );
    });

    it('should share one import between two names for the same library', () => {
      expect(
        transformModule(
          `import _ from 'lodash';\nimport * as L from 'lodash-es';\n_.map([]); L.map([]);`,
          '/app/main.js',
          OPTIONS
        ).output?.code
      ).toBe(`import __esToolkit_map from 'es-toolkit/compat/map';\n;\n__esToolkit_map([]); __esToolkit_map([]);`);
    });

    it('should remove an import that is not used', () => {
      expect(transformModule(`foo()\nimport _ from 'lodash'\n(bar)()`, '/app/main.js', OPTIONS).output?.code).toBe(
        `foo()\n;\n(bar)()`
      );
    });
  });

  describe('scopes', () => {
    it('should not mix up `_` with a parameter or a variable of the same name', () => {
      expect(
        transformModule(
          `import _ from 'lodash';\n` +
            `_.map([1], _ => _.name);\n` +
            `function a(_) { return _(1); }\n` +
            `function b() { { let _ = {}; _.chain; } return _.get({}, 'a'); }\n` +
            `try {} catch (_) { _.chain(); }\n` +
            `for (const _ of []) { _(); }\n` +
            `const c = function _() { return _.chain; };\n` +
            `const d = class _ { static x = _.chain; };\n` +
            `const e = ({ _ }, [f = _]) => _.chain;`,
          '/app/main.js',
          OPTIONS
        ).output?.code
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
      expect(
        transformModule(
          `import _ from 'lodash';\nfunction f() { _.chain; if (1) { var _ = {}; } }\n_.map([]);`,
          '/app/main.js',
          OPTIONS
        ).output?.code
      ).toBe(
        `import __esToolkit_map from 'es-toolkit/compat/map';\nfunction f() { _.chain; if (1) { var _ = {}; } }\n__esToolkit_map([]);`
      );
    });

    it('should read the outer variable in a default parameter', () => {
      expect(
        transformModule(
          `import _ from 'lodash';\nfunction f(a = _.noop) { var _ = 1; return _; }`,
          '/app/main.js',
          OPTIONS
        ).output?.code
      ).toBe(
        `import __esToolkit_noop from 'es-toolkit/compat/noop';\nfunction f(a = __esToolkit_noop) { var _ = 1; return _; }`
      );
    });

    it('should ignore property names, labels, and object keys', () => {
      expect(
        transformModule(
          `import _ from 'lodash';\n_: for (;;) { break _; }\nx._; ({ _: 1 }); class A { _() {} _ = _.noop; }`,
          '/app/main.js',
          OPTIONS
        ).output?.code
      ).toBe(
        `import __esToolkit_noop from 'es-toolkit/compat/noop';\n_: for (;;) { break _; }\nx._; ({ _: 1 }); class A { _() {} _ = __esToolkit_noop; }`
      );
    });
  });

  describe('`_` as a placeholder', () => {
    it('should replace placeholder arguments with the placeholder of the function', () => {
      expect(
        transformModule(`import _ from 'lodash';\n_.partial(f, _, 2);`, '/app/main.js', OPTIONS).output?.code
      ).toBe(
        `import __esToolkit_partial from 'es-toolkit/compat/partial';\n__esToolkit_partial(f, __esToolkit_partial.placeholder, 2);`
      );
      expect(
        transformModule(`import _ from 'lodash';\n_.partialRight(f, _, 2);`, '/app/main.js', OPTIONS).output?.code
      ).toBe(
        `import __esToolkit_partialRight from 'es-toolkit/compat/partialRight';\n__esToolkit_partialRight(f, __esToolkit_partialRight.placeholder, 2);`
      );
      expect(
        transformModule(`import _ from 'lodash';\n_.bind(f, null, _, 2);`, '/app/main.js', OPTIONS).output?.code
      ).toBe(
        `import __esToolkit_bind from 'es-toolkit/compat/bind';\n__esToolkit_bind(f, null, __esToolkit_bind.placeholder, 2);`
      );
      expect(
        transformModule(`import _ from 'lodash';\n_.bindKey(o, 'f', _, 2);`, '/app/main.js', OPTIONS).output?.code
      ).toBe(
        `import __esToolkit_bindKey from 'es-toolkit/compat/bindKey';\n__esToolkit_bindKey(o, 'f', __esToolkit_bindKey.placeholder, 2);`
      );
      expect(
        transformModule(`import _ from 'lodash';\n_.curry(f)(_, 2)(1);`, '/app/main.js', OPTIONS).output?.code
      ).toBe(
        `import __esToolkit_curry from 'es-toolkit/compat/curry';\n__esToolkit_curry(f)(__esToolkit_curry.placeholder, 2)(1);`
      );
      expect(
        transformModule(`import _ from 'lodash';\n_.curryRight(f)(1)(_, 2);`, '/app/main.js', OPTIONS).output?.code
      ).toBe(
        `import __esToolkit_curryRight from 'es-toolkit/compat/curryRight';\n__esToolkit_curryRight(f)(1)(__esToolkit_curryRight.placeholder, 2);`
      );
    });

    it('should work for a namespace import and for `require`', () => {
      expect(
        transformModule(`import * as _ from 'lodash';\n_.partial(f, _, 2);`, '/app/main.js', OPTIONS).output?.code
      ).toBe(
        `import __esToolkit_partial from 'es-toolkit/compat/partial';\n__esToolkit_partial(f, __esToolkit_partial.placeholder, 2);`
      );
      expect(
        transformModule(`const _ = require('lodash');\n_.partial(f, _, 2);`, '/app/main.js', OPTIONS).output?.code
      ).toBe(
        `const __esToolkit_partial = require('es-toolkit/compat/partial');\n__esToolkit_partial(f, __esToolkit_partial.placeholder, 2);`
      );
    });

    it('should not take the `this` argument of `bind` for a placeholder', () => {
      const { output, usesCompatObject } = transformModule(
        `import _ from 'lodash';\n_.bind(f, _);`,
        '/app/main.js',
        OPTIONS
      );

      expect(output?.code).toBe(`import _ from 'es-toolkit/compat';\n_.bind(f, _);`);
      expect(usesCompatObject).toBe(true);
    });
  });

  describe('`_` in ways that need Lodash', () => {
    it('should keep Lodash when `_` is called', () => {
      expect(
        transformModule(`import _ from 'lodash';\n_([1]).map(f).value(); _.map([]);`, '/app/main.js', OPTIONS)
      ).toEqual({ output: null, keptLodash: ['_(…)'], usesCompatObject: false });
      expect(transformModule(`import _ from 'lodash';\nnew _([1]);`, '/app/main.js', OPTIONS)).toEqual({
        output: null,
        keptLodash: ['_(…)'],
        usesCompatObject: false,
      });
      expect(transformModule(`const _ = require('lodash');\n_([1]).map(f).value();`, '/app/main.js', OPTIONS)).toEqual({
        output: null,
        keptLodash: ['_(…)'],
        usesCompatObject: false,
      });
    });

    it('should keep Lodash when an unsupported member is used', () => {
      expect(transformModule(`import _ from 'lodash';\n_.chain([1]); _.map([]);`, '/app/main.js', OPTIONS)).toEqual({
        output: null,
        keptLodash: ['_.chain'],
        usesCompatObject: false,
      });
      expect(transformModule(`import _ from 'lodash';\n_.mixin({});`, '/app/main.js', OPTIONS)).toEqual({
        output: null,
        keptLodash: ['_.mixin'],
        usesCompatObject: false,
      });
      expect(transformModule(`import _ from 'lodash';\nconsole.log(_.VERSION);`, '/app/main.js', OPTIONS)).toEqual({
        output: null,
        keptLodash: ['_.VERSION'],
        usesCompatObject: false,
      });
      expect(
        transformModule(`import * as _ from 'lodash';\n_.tap(1, f); _.thru(1, f);`, '/app/main.js', OPTIONS)
      ).toEqual({ output: null, keptLodash: ['_.tap', '_.thru'], usesCompatObject: false });
    });

    it('should keep Lodash even if `_` is also used as a value', () => {
      expect(transformModule(`import _ from 'lodash';\nfn(_); _.chain([1]);`, '/app/main.js', OPTIONS)).toEqual({
        output: null,
        keptLodash: ['_.chain'],
        usesCompatObject: false,
      });
    });

    it('should keep Lodash when an unsupported member is destructured', () => {
      expect(transformModule(`import _ from 'lodash';\nconst { chain, map } = _;`, '/app/main.js', OPTIONS)).toEqual({
        output: null,
        keptLodash: ['_.chain'],
        usesCompatObject: false,
      });
    });

    it('should keep Lodash when it is changed', () => {
      expect(transformModule(`import _ from 'lodash';\n_.map = f;`, '/app/main.js', OPTIONS)).toEqual({
        output: null,
        keptLodash: ['_.map = …'],
        usesCompatObject: false,
      });
      expect(transformModule(`import _ from 'lodash';\ndelete _.map;`, '/app/main.js', OPTIONS)).toEqual({
        output: null,
        keptLodash: ['_.map = …'],
        usesCompatObject: false,
      });
      expect(transformModule(`let _ = require('lodash');\n_ = f;`, '/app/main.js', OPTIONS)).toEqual({
        output: null,
        keptLodash: ['_ = …'],
        usesCompatObject: false,
      });
    });
  });

  describe('`_` as a value', () => {
    it('should use the default object of es-toolkit/compat, and leave member access alone', () => {
      expect(
        transformModule(`import _ from 'lodash';\nfn(_); _.isEqual(1, 2);`, '/app/main.js', OPTIONS)
      ).toMatchObject({
        output: { code: `import _ from 'es-toolkit/compat';\nfn(_); _.isEqual(1, 2);` },
        keptLodash: [],
        usesCompatObject: true,
      });
      expect(transformModule(`import _ from 'lodash';\n_[name]();`, '/app/main.js', OPTIONS)).toMatchObject({
        output: { code: `import _ from 'es-toolkit/compat';\n_[name]();` },
        keptLodash: [],
        usesCompatObject: true,
      });
      expect(transformModule(`import _ from 'lodash';\n({ ..._ });`, '/app/main.js', OPTIONS)).toMatchObject({
        output: { code: `import _ from 'es-toolkit/compat';\n({ ..._ });` },
        keptLodash: [],
        usesCompatObject: true,
      });
      expect(transformModule(`import _ from 'lodash';\n({ _ });`, '/app/main.js', OPTIONS)).toMatchObject({
        output: { code: `import _ from 'es-toolkit/compat';\n({ _ });` },
        keptLodash: [],
        usesCompatObject: true,
      });
      expect(transformModule(`import _ from 'lodash';\nexport { _ };`, '/app/main.js', OPTIONS)).toMatchObject({
        output: { code: `import _ from 'es-toolkit/compat';\nexport { _ };` },
        keptLodash: [],
        usesCompatObject: true,
      });
      expect(transformModule(`import _ from 'lodash';\nconst { map } = _;`, '/app/main.js', OPTIONS)).toMatchObject({
        output: { code: `import _ from 'es-toolkit/compat';\nconst { map } = _;` },
        keptLodash: [],
        usesCompatObject: true,
      });
    });

    it('should turn a namespace import into a default import', () => {
      expect(transformModule(`import * as _ from 'lodash';\nfn(_);`, '/app/main.js', OPTIONS)).toMatchObject({
        output: { code: `import _ from 'es-toolkit/compat';\nfn(_);` },
        keptLodash: [],
        usesCompatObject: true,
      });
    });

    it('should read `default` with `require`', () => {
      expect(transformModule(`const _ = require('lodash');\nfn(_);`, '/app/main.js', OPTIONS)).toMatchObject({
        output: { code: `const _ = require('es-toolkit/compat').default;\nfn(_);` },
        keptLodash: [],
        usesCompatObject: true,
      });
      expect(transformModule(`export const _ = require('lodash');`, '/app/main.js', OPTIONS)).toMatchObject({
        output: { code: `export const _ = require('es-toolkit/compat').default;` },
        keptLodash: [],
        usesCompatObject: true,
      });
    });

    it('should move named imports of the same declaration to subpaths', () => {
      expect(transformModule(`import _, { map } from 'lodash';\nfn(_, map);`, '/app/main.js', OPTIONS)).toMatchObject({
        output: { code: `import _ from 'es-toolkit/compat'; import map from 'es-toolkit/compat/map';\nfn(_, map);` },
        keptLodash: [],
        usesCompatObject: true,
      });
    });
  });

  describe('modules that hold one Lodash function', () => {
    it('should rewrite `lodash/{function}`', () => {
      expect(transformModule(`import isEqual from 'lodash/isEqual';`, '/app/main.js', OPTIONS).output?.code).toBe(
        `import isEqual from 'es-toolkit/compat/isEqual';`
      );
      expect(transformModule(`import isEqual from 'lodash/isEqual.js';`, '/app/main.js', OPTIONS).output?.code).toBe(
        `import isEqual from 'es-toolkit/compat/isEqual';`
      );
      expect(transformModule(`import isEqual from "lodash-es/isEqual";`, '/app/main.js', OPTIONS).output?.code).toBe(
        `import isEqual from "es-toolkit/compat/isEqual";`
      );
      expect(transformModule(`import isEqual from 'lodash-es/isEqual.js';`, '/app/main.js', OPTIONS).output?.code).toBe(
        `import isEqual from 'es-toolkit/compat/isEqual';`
      );
      expect(
        transformModule(`import { default as eq } from 'lodash/isEqual';`, '/app/main.js', OPTIONS).output?.code
      ).toBe(`import { default as eq } from 'es-toolkit/compat/isEqual';`);
      expect(transformModule(`import toPairs from 'lodash/entries';`, '/app/main.js', OPTIONS).output?.code).toBe(
        `import toPairs from 'es-toolkit/compat/toPairs';`
      );
      expect(
        transformModule(`export { default as isEqual } from 'lodash/isEqual';`, '/app/main.js', OPTIONS).output?.code
      ).toBe(`export { default as isEqual } from 'es-toolkit/compat/isEqual';`);
    });

    it('should rewrite `lodash.{function}`', () => {
      expect(transformModule(`import isEqual from 'lodash.isequal';`, '/app/main.js', OPTIONS).output?.code).toBe(
        `import isEqual from 'es-toolkit/compat/isEqual';`
      );
      expect(transformModule(`import cloneDeep from 'lodash.clonedeep';`, '/app/main.js', OPTIONS).output?.code).toBe(
        `import cloneDeep from 'es-toolkit/compat/cloneDeep';`
      );
    });

    it('should turn a namespace that is used as the function into a default import', () => {
      expect(
        transformModule(`import * as debounce from 'lodash/debounce';\ndebounce(f);`, '/app/main.js', OPTIONS).output
          ?.code
      ).toBe(`import debounce from 'es-toolkit/compat/debounce';\ndebounce(f);`);
      expect(
        transformModule(`import * as ns from 'lodash/debounce';\nns.default(f);`, '/app/main.js', OPTIONS).output?.code
      ).toBe(`import * as ns from 'es-toolkit/compat/debounce';\nns.default(f);`);
    });

    it('should rewrite a dynamic import of one function', () => {
      expect(
        transformModule(`const { default: get } = await import('lodash/get');`, '/app/main.js', OPTIONS).output?.code
      ).toBe(`const { default: get } = await import('es-toolkit/compat/get');`);
    });

    it('should keep names that the subpath does not export', () => {
      const { output, keptLodash } = transformModule(
        `import partial, { placeholder } from 'lodash/partial';`,
        '/app/main.js',
        OPTIONS
      );

      expect(output).toBeNull();
      expect(keptLodash).toEqual(['lodash/partial']);
    });
  });

  describe('require', () => {
    it('should replace the string of `lodash/{function}` and `lodash.{function}` anywhere', () => {
      expect(transformModule(`var isEqual = require('lodash/isEqual');`, '/app/main.js', OPTIONS).output?.code).toBe(
        `var isEqual = require('es-toolkit/compat/isEqual');`
      );
      expect(
        transformModule(
          `function f() { return interop(require("lodash.isequal")).default(1, 2); }`,
          '/app/main.js',
          OPTIONS
        ).output?.code
      ).toBe(`function f() { return interop(require("es-toolkit/compat/isEqual")).default(1, 2); }`);
    });

    it('should require each destructured function on its own', () => {
      expect(
        transformModule(`const { isEqual, get: read } = require('lodash');`, '/app/main.js', OPTIONS).output?.code
      ).toBe(`const isEqual = require('es-toolkit/compat/isEqual'), read = require('es-toolkit/compat/get');`);
      expect(
        transformModule(`function f() { var a = 1, { map } = require('lodash'), b = 2; }`, '/app/main.js', OPTIONS)
          .output?.code
      ).toBe(`function f() { var a = 1, map = require('es-toolkit/compat/map'), b = 2; }`);
    });

    it('should leave unsupported functions in Lodash', () => {
      const { output, keptLodash } = transformModule(
        `const { sortedUniq, uniq } = require('lodash');`,
        '/app/main.js',
        OPTIONS
      );

      expect(output?.code).toBe(`const uniq = require('es-toolkit/compat/uniq'), { sortedUniq } = require('lodash');`);
      expect(keptLodash).toEqual(['sortedUniq']);
    });

    it('should keep a pattern with rest or computed names', () => {
      const { output, keptLodash } = transformModule(
        `const { map, ...rest } = require('lodash');`,
        '/app/main.js',
        OPTIONS
      );

      expect(output).toBeNull();
      expect(keptLodash).toEqual([`{ map, ...rest } = require('lodash')`]);
    });

    it('should rewrite `_` like an import', () => {
      expect(
        transformModule(`const _ = require('lodash');\n_.map(_.get({}, 'a'));`, '/app/main.js', OPTIONS).output?.code
      ).toBe(
        `const __esToolkit_map = require('es-toolkit/compat/map'), __esToolkit_get = require('es-toolkit/compat/get');\n` +
          `__esToolkit_map(__esToolkit_get({}, 'a'));`
      );
      expect(
        transformModule(`var a = 1, _ = require('lodash'), b = _.now();`, '/app/main.js', OPTIONS).output?.code
      ).toBe(`var a = 1, __esToolkit_now = require('es-toolkit/compat/now'), b = __esToolkit_now();`);
    });

    it('should rewrite code compiled by TypeScript', () => {
      expect(
        transformModule(`var lodash_1 = require("lodash");\n(0, lodash_1.isEqual)(1, 2);`, '/app/main.js', OPTIONS)
          .output?.code
      ).toBe(`var __esToolkit_isEqual = require('es-toolkit/compat/isEqual');\n(0, __esToolkit_isEqual)(1, 2);`);
    });

    it('should give each variable its own names', () => {
      expect(
        transformModule(
          `function f() { var _ = require('lodash'); return _.map; }\nfunction g() { var _ = require('lodash'); return _.map; }`,
          '/app/main.js',
          OPTIONS
        ).output?.code
      ).toBe(
        `function f() { var __esToolkit_map = require('es-toolkit/compat/map'); return __esToolkit_map; }\n` +
          `function g() { var __esToolkit_map_1 = require('es-toolkit/compat/map'); return __esToolkit_map_1; }`
      );
    });

    it('should remove a variable that is not used', () => {
      expect(transformModule(`var _ = require('lodash');\nfoo();`, '/app/main.js', OPTIONS).output?.code).toBe(
        `;\nfoo();`
      );
      expect(transformModule(`var a = 1, _ = require('lodash');`, '/app/main.js', OPTIONS).output?.code).toBe(
        `var a = 1, _ = undefined;`
      );
    });

    it('should rewrite a member of the call', () => {
      expect(transformModule(`module.exports = require('lodash').isEqual;`, '/app/main.js', OPTIONS).output?.code).toBe(
        `module.exports = require('es-toolkit/compat/isEqual');`
      );
    });

    it('should keep `require` in a place where the use of Lodash is unknown', () => {
      const { output, keptLodash } = transformModule(
        `module.exports = factory(require('lodash'));`,
        '/app/main.js',
        OPTIONS
      );

      expect(output).toBeNull();
      expect(keptLodash).toEqual([`require('lodash')`]);
    });

    it('should ignore a local function named `require`', () => {
      const { output, keptLodash } = transformModule(
        `(function (require, module) { require('lodash/isEqual'); })(a, b);`,
        '/app/main.js',
        OPTIONS
      );

      expect(output).toBeNull();
      expect(keptLodash).toEqual([]);
    });

    it('should parse a CommonJS file that returns at the top level', () => {
      expect(transformModule(`if (x) return;\nrequire('lodash/map');`, '/app/main.js', OPTIONS).output?.code).toBe(
        `if (x) return;\nrequire('es-toolkit/compat/map');`
      );
    });
  });

  describe('re-exports', () => {
    it('should move each function to its subpath', () => {
      expect(transformModule(`export { isEqual } from 'lodash';`, '/app/main.js', OPTIONS).output?.code).toBe(
        `export { default as isEqual } from 'es-toolkit/compat/isEqual';`
      );
      expect(
        transformModule(`export { isEqual as eq, get as default } from 'lodash';`, '/app/main.js', OPTIONS).output?.code
      ).toBe(
        `export { default as eq } from 'es-toolkit/compat/isEqual'; export { default } from 'es-toolkit/compat/get';`
      );
    });

    it('should leave unsupported functions in Lodash', () => {
      const { output, keptLodash } = transformModule(`export { chain, map } from 'lodash';`, '/app/main.js', OPTIONS);

      expect(output?.code).toBe(
        `export { default as map } from 'es-toolkit/compat/map'; export { chain } from 'lodash';`
      );
      expect(keptLodash).toEqual(['chain']);
    });

    it('should treat a re-exported `_` as a value', () => {
      const { output, usesCompatObject } = transformModule(
        `export { default as _ } from 'lodash';`,
        '/app/main.js',
        OPTIONS
      );

      expect(output?.code).toBe(`export { default as _ } from 'es-toolkit/compat';`);
      expect(usesCompatObject).toBe(true);
    });
  });

  describe('code that stays in Lodash with a report', () => {
    it('should keep `export *`, dynamic imports, and dynamic `require`', () => {
      expect(transformModule(`export * from 'lodash';`, '/app/main.js', OPTIONS)).toEqual({
        output: null,
        keptLodash: [`export * from 'lodash'`],
        usesCompatObject: false,
      });
      expect(transformModule(`export * as _ from 'lodash';`, '/app/main.js', OPTIONS)).toEqual({
        output: null,
        keptLodash: [`export * as _ from 'lodash'`],
        usesCompatObject: false,
      });
      expect(transformModule(`const _ = await import('lodash');`, '/app/main.js', OPTIONS)).toEqual({
        output: null,
        keptLodash: [`import('lodash')`],
        usesCompatObject: false,
      });
      expect(transformModule(`const name = 'lodash'; require(name);`, '/app/main.js', OPTIONS)).toEqual({
        output: null,
        keptLodash: [`require(name)`],
        usesCompatObject: false,
      });
      expect(transformModule('require(`lodash/${name}`);', '/app/main.js', OPTIONS)).toEqual({
        output: null,
        keptLodash: ['require(`lodash/${name}`)'],
        usesCompatObject: false,
      });
    });

    it('should not report `require` of a name that has nothing to do with Lodash', () => {
      expect(
        transformModule(
          `const text = 'lodash'; const name = './a'; require(name); require(other);`,
          '/app/main.js',
          OPTIONS
        )
      ).toEqual({ output: null, keptLodash: [], usesCompatObject: false });
    });

    it('should keep `lodash/fp`, internal modules, and unsupported functions', () => {
      expect(transformModule(`import fp from 'lodash/fp';`, '/app/main.js', OPTIONS)).toEqual({
        output: null,
        keptLodash: ['lodash/fp'],
        usesCompatObject: false,
      });
      expect(transformModule(`import map from 'lodash/fp/map';`, '/app/main.js', OPTIONS)).toEqual({
        output: null,
        keptLodash: ['lodash/fp/map'],
        usesCompatObject: false,
      });
      expect(transformModule(`const baseGet = require('lodash/_baseGet');`, '/app/main.js', OPTIONS)).toEqual({
        output: null,
        keptLodash: ['lodash/_baseGet'],
        usesCompatObject: false,
      });
      expect(transformModule(`import chain from 'lodash/chain';`, '/app/main.js', OPTIONS)).toEqual({
        output: null,
        keptLodash: ['lodash/chain'],
        usesCompatObject: false,
      });
      expect(transformModule(`import sortedUniq from 'lodash.sorteduniq';`, '/app/main.js', OPTIONS)).toEqual({
        output: null,
        keptLodash: ['lodash.sorteduniq'],
        usesCompatObject: false,
      });
    });

    it('should not touch packages with similar names', () => {
      expect(
        transformModule(
          `import a from 'lodash-webpack-plugin'; import b from './lodash'; import c from 'lodashes';`,
          '/app/main.js',
          OPTIONS
        )
      ).toEqual({ output: null, keptLodash: [], usesCompatObject: false });
    });

    it('should report a file that cannot be parsed', () => {
      expect(transformModule(`import _ from 'lodash'; const x: number = 1;`, '/app/main.js', OPTIONS)).toEqual({
        output: null,
        keptLodash: ['(the file could not be parsed)'],
        usesCompatObject: false,
      });
      expect(transformModule(`<script>import _ from 'lodash'</script>`, '/app/App.vue', OPTIONS).keptLodash).toEqual([
        '(the file is not compiled yet: put this plugin after the one that compiles it)',
      ]);
    });
  });

  describe('TypeScript and JSX', () => {
    const id = '/app/main.ts';

    it('should not touch types', () => {
      const code =
        `import type { DebouncedFunc } from 'lodash';\n` +
        `import type _ from 'lodash';\n` +
        `type Lodash = typeof import('lodash');`;

      expect(transformModule(code, id, OPTIONS).output).toBeNull();
      expect(transformModule(code, id, OPTIONS).keptLodash).toEqual([]);
    });

    it('should leave type specifiers in a type-only import', () => {
      expect(transformModule(`import { debounce, type DebouncedFunc } from 'lodash';`, id, OPTIONS).output?.code).toBe(
        `import debounce from 'es-toolkit/compat/debounce'; import type { DebouncedFunc } from 'lodash';`
      );
    });

    it('should not report names that are only used as types', () => {
      const { output, keptLodash } = transformModule(
        `import { debounce, DebouncedFunc } from 'lodash';\nconst f: DebouncedFunc<any> = debounce(g);`,
        id,
        OPTIONS
      );

      expect(output?.code).toBe(
        `import debounce from 'es-toolkit/compat/debounce'; import type { DebouncedFunc } from 'lodash';\nconst f: DebouncedFunc<any> = debounce(g);`
      );
      expect(keptLodash).toEqual([]);
    });

    it('should ignore types when it looks at how `_` is used', () => {
      expect(
        transformModule(
          `import _ from 'lodash';\nlet a: _.Dictionary<string>, b: typeof _;\n_.map(a as _.List<any>);`,
          id,
          OPTIONS
        ).output?.code
      ).toBe(
        `import __esToolkit_map from 'es-toolkit/compat/map';\nlet a: _.Dictionary<string>, b: typeof _;\n__esToolkit_map(a as _.List<any>);`
      );
    });

    it('should see through type assertions', () => {
      expect(
        transformModule(`import _ from 'lodash';\n(_ as any).partial(f, _ as any, 2); _!.map([]);`, id, OPTIONS).output
          ?.code
      ).toBe(
        `import __esToolkit_partial from 'es-toolkit/compat/partial'; import __esToolkit_map from 'es-toolkit/compat/map';\n` +
          `__esToolkit_partial(f, __esToolkit_partial.placeholder, 2); __esToolkit_map([]);`
      );
      expect(transformModule(`import _ from 'lodash';\n(_ as any).chain([1]);`, id, OPTIONS).keptLodash).toEqual([
        '_.chain',
      ]);
    });

    it('should rewrite `import = require()` of one function', () => {
      expect(
        transformModule(`import isEqual = require('lodash/isEqual');`, '/app/main.cts', OPTIONS).output?.code
      ).toBe(`import isEqual = require('es-toolkit/compat/isEqual');`);
      expect(transformModule(`import _ = require('lodash');`, '/app/main.cts', OPTIONS).keptLodash).toEqual([
        `import = require('lodash')`,
      ]);
    });

    it('should parse JSX in `.js` and `.tsx` files', () => {
      const code = `import _ from 'lodash';\nexport default () => <a b={_.noop}>{_.map([])}</a>;`;
      const expected = `import __esToolkit_noop from 'es-toolkit/compat/noop'; import __esToolkit_map from 'es-toolkit/compat/map';\nexport default () => <a b={__esToolkit_noop}>{__esToolkit_map([])}</a>;`;

      expect(transformModule(code, '/app/main.js', OPTIONS).output?.code).toBe(expected);
      expect(transformModule(code, '/app/main.tsx', OPTIONS).output?.code).toBe(expected);
    });
  });

  describe('excludeFunctions', () => {
    const excludeFunctions = new Set(['cloneDeep']);

    it('should leave the functions in Lodash without a report', () => {
      const { output, keptLodash } = transformModule(
        `import { cloneDeep, map } from 'lodash';\ncloneDeep(map([]));`,
        '/app/main.js',
        { ...OPTIONS, excludeFunctions }
      );

      expect(output?.code).toBe(
        `import map from 'es-toolkit/compat/map'; import { cloneDeep } from 'lodash';\ncloneDeep(map([]));`
      );
      expect(keptLodash).toEqual([]);
    });

    it('should apply to every way to import a function', () => {
      const code =
        `import _ from 'lodash';\nimport a from 'lodash/cloneDeep';\nimport b from 'lodash.clonedeep';\n` +
        `const { cloneDeep } = require('lodash');\n_.cloneDeep(_.map([]));`;

      expect(transformModule(code, '/app/main.js', { ...OPTIONS, excludeFunctions }).output).toBeNull();
      expect(transformModule(code, '/app/main.js', { ...OPTIONS, excludeFunctions }).keptLodash).toEqual([]);
    });
  });

  describe('source maps', () => {
    it('should include the original file', () => {
      const code = `import _ from 'lodash';\n_.map([]);`;
      const map = transformModule(code, '/app/main.js', OPTIONS).output!.map;

      expect(map.sources).toEqual(['/app/main.js']);
      expect(map.sourcesContent).toEqual([code]);
    });
  });
});

describe('transformModule with es-toolkit', () => {
  describe('named imports from es-toolkit', () => {
    it('should move each function of the root to its subpath', () => {
      expect(
        transformModule(`import { chunk, debounce as d } from 'es-toolkit';`, '/app/main.js', OPTIONS).output?.code
      ).toBe(
        `import { chunk } from 'es-toolkit/array/chunk'; import { debounce as d } from 'es-toolkit/function/debounce';`
      );
    });

    it('should move each function of a category', () => {
      expect(transformModule(`import { sum } from 'es-toolkit/math';`, '/app/main.js', OPTIONS).output?.code).toBe(
        `import { sum } from 'es-toolkit/math/sum';`
      );
    });

    it('should pick the category that the entry point exports the function from', () => {
      expect(transformModule(`import { sum } from 'es-toolkit';`, '/app/main.js', OPTIONS).output?.code).toBe(
        `import { sum } from 'es-toolkit/math/sum';`
      );
      expect(transformModule(`import { sum } from 'es-toolkit/bigint';`, '/app/main.js', OPTIONS).output?.code).toBe(
        `import { sum } from 'es-toolkit/bigint/sum';`
      );
      expect(transformModule(`import { countBy } from 'es-toolkit';`, '/app/main.js', OPTIONS).output?.code).toBe(
        `import { countBy } from 'es-toolkit/array/countBy';`
      );
      expect(transformModule(`import { countBy } from 'es-toolkit/map';`, '/app/main.js', OPTIONS).output?.code).toBe(
        `import { countBy } from 'es-toolkit/map/countBy';`
      );
    });

    it('should find functions in a file with another name', () => {
      expect(transformModule(`import { Mutex } from 'es-toolkit';`, '/app/main.js', OPTIONS).output?.code).toBe(
        `import { Mutex } from 'es-toolkit/promise/mutex';`
      );
      expect(transformModule(`import { isJSONArray } from 'es-toolkit';`, '/app/main.js', OPTIONS).output?.code).toBe(
        `import { isJSONArray } from 'es-toolkit/predicate/isJSONValue';`
      );
    });

    it('should rename aliases', () => {
      expect(transformModule(`import { assert } from 'es-toolkit';`, '/app/main.js', OPTIONS).output?.code).toBe(
        `import { invariant as assert } from 'es-toolkit/util/invariant';`
      );
      expect(
        transformModule(`import { assert as check } from 'es-toolkit/util';`, '/app/main.js', OPTIONS).output?.code
      ).toBe(`import { invariant as check } from 'es-toolkit/util/invariant';`);
    });

    it('should use the default export of es-toolkit/compat subpaths', () => {
      expect(
        transformModule(`import { isEqual } from 'es-toolkit/compat';`, '/app/main.js', OPTIONS).output?.code
      ).toBe(`import isEqual from 'es-toolkit/compat/isEqual';`);
    });

    it('should leave names that it does not know', () => {
      const { output, keptLodash } = transformModule(
        `import { chunk, nope } from 'es-toolkit';\nnope();`,
        '/app/main.js',
        OPTIONS
      );

      expect(output?.code).toBe(
        `import { chunk } from 'es-toolkit/array/chunk'; import { nope } from 'es-toolkit';\nnope();`
      );
      expect(keptLodash).toEqual([]);
    });
  });

  describe('namespace and default imports', () => {
    it('should rewrite a namespace when every use is a known member', () => {
      expect(
        transformModule(`import * as et from 'es-toolkit';\net.chunk([], 1); et.assert(1);`, '/app/main.js', OPTIONS)
          .output?.code
      ).toBe(
        `import { chunk as __esToolkit_chunk } from 'es-toolkit/array/chunk'; import { invariant as __esToolkit_assert } from 'es-toolkit/util/invariant';\n` +
          `__esToolkit_chunk([], 1); __esToolkit_assert(1);`
      );
    });

    it('should rewrite the default object of es-toolkit/compat', () => {
      expect(
        transformModule(`import _ from 'es-toolkit/compat';\n_.map([]); _.partial(f, _, 1);`, '/app/main.js', OPTIONS)
          .output?.code
      ).toBe(
        `import __esToolkit_map from 'es-toolkit/compat/map'; import __esToolkit_partial from 'es-toolkit/compat/partial';\n` +
          `__esToolkit_map([]); __esToolkit_partial(f, __esToolkit_partial.placeholder, 1);`
      );
    });

    it('should keep the import in every other case', () => {
      expect(transformModule(`import * as et from 'es-toolkit';\nfn(et);`, '/app/main.js', OPTIONS).output).toBeNull();
      expect(
        transformModule(`import * as et from 'es-toolkit';\net.nope();`, '/app/main.js', OPTIONS).output
      ).toBeNull();
      expect(transformModule(`import _ from 'es-toolkit/compat';\nfn(_);`, '/app/main.js', OPTIONS).output).toBeNull();
      expect(transformModule(`import _ from 'es-toolkit/compat';\n_([1]);`, '/app/main.js', OPTIONS).output).toBeNull();
      expect(
        transformModule(`import * as c from 'es-toolkit/compat';\nc.partial(f, c, 1);`, '/app/main.js', OPTIONS).output
      ).toBeNull();
      expect(transformModule(`import et from 'es-toolkit';\net.chunk();`, '/app/main.js', OPTIONS).output).toBeNull();
      expect(
        transformModule(`import _ from 'es-toolkit/compat';\n_.chain([1]);`, '/app/main.js', OPTIONS).keptLodash
      ).toEqual([]);
    });
  });

  describe('require', () => {
    it('should require each function on its own', () => {
      expect(transformModule(`const { chunk } = require('es-toolkit');`, '/app/main.js', OPTIONS).output?.code).toBe(
        `const { chunk } = require('es-toolkit/array/chunk');`
      );
      expect(
        transformModule(`const { assert: check, sum } = require('es-toolkit');`, '/app/main.js', OPTIONS).output?.code
      ).toBe(
        `const { invariant: check } = require('es-toolkit/util/invariant'), { sum } = require('es-toolkit/math/sum');`
      );
      expect(
        transformModule(`const { isEqual } = require('es-toolkit/compat');`, '/app/main.js', OPTIONS).output?.code
      ).toBe(`const isEqual = require('es-toolkit/compat/isEqual');`);
    });

    it('should rewrite a variable that holds the library', () => {
      expect(
        transformModule(`const et = require('es-toolkit');\net.chunk([], 1);`, '/app/main.js', OPTIONS).output?.code
      ).toBe(`const { chunk: __esToolkit_chunk } = require('es-toolkit/array/chunk');\n__esToolkit_chunk([], 1);`);
      expect(transformModule(`const et = require('es-toolkit');\nfn(et);`, '/app/main.js', OPTIONS).output).toBeNull();
    });

    it('should rewrite a member of the call', () => {
      expect(transformModule(`const chunk = require('es-toolkit').chunk;`, '/app/main.js', OPTIONS).output?.code).toBe(
        `const chunk = require('es-toolkit/array/chunk').chunk;`
      );
      expect(
        transformModule(`module.exports = require('es-toolkit/compat').default;`, '/app/main.js', OPTIONS).output
      ).toBeNull();
    });
  });

  describe('re-exports', () => {
    it('should move each function to its subpath', () => {
      expect(transformModule(`export { chunk } from 'es-toolkit';`, '/app/main.js', OPTIONS).output?.code).toBe(
        `export { chunk } from 'es-toolkit/array/chunk';`
      );
      expect(
        transformModule(`export { chunk as split, assert } from 'es-toolkit';`, '/app/main.js', OPTIONS).output?.code
      ).toBe(
        `export { chunk as split } from 'es-toolkit/array/chunk'; export { invariant as assert } from 'es-toolkit/util/invariant';`
      );
      expect(
        transformModule(`export { isEqual } from 'es-toolkit/compat';`, '/app/main.js', OPTIONS).output?.code
      ).toBe(`export { default as isEqual } from 'es-toolkit/compat/isEqual';`);
    });
  });

  describe('types', () => {
    const id = '/app/main.ts';

    it('should leave type specifiers at the original path', () => {
      expect(
        transformModule(`import { chunk, type DebouncedFunction } from 'es-toolkit';`, id, OPTIONS).output?.code
      ).toBe(`import { chunk } from 'es-toolkit/array/chunk'; import type { DebouncedFunction } from 'es-toolkit';`);
      expect(
        transformModule(`export { chunk, type DebouncedFunction as D } from 'es-toolkit';`, id, OPTIONS).output?.code
      ).toBe(
        `export { chunk } from 'es-toolkit/array/chunk'; export type { DebouncedFunction as D } from 'es-toolkit';`
      );
    });

    it('should leave types that are imported without `type`', () => {
      expect(
        transformModule(
          `import { chunk, DebouncedFunction } from 'es-toolkit';\nlet f: DebouncedFunction<any>;`,
          id,
          OPTIONS
        ).output?.code
      ).toBe(
        `import { chunk } from 'es-toolkit/array/chunk'; import type { DebouncedFunction } from 'es-toolkit';\nlet f: DebouncedFunction<any>;`
      );
    });

    it('should not touch imports of types only', () => {
      expect(transformModule(`import type { DebouncedFunction } from 'es-toolkit';`, id, OPTIONS).output).toBeNull();
      expect(transformModule(`import { type DebouncedFunction } from 'es-toolkit';`, id, OPTIONS).output).toBeNull();
    });
  });

  describe('imports that stay', () => {
    it('should keep `export *` and dynamic imports', () => {
      expect(transformModule(`export * from 'es-toolkit';`, '/app/main.js', OPTIONS).output).toBeNull();
      expect(transformModule(`await import('es-toolkit');`, '/app/main.js', OPTIONS).output).toBeNull();
    });

    it('should keep entry points without subpaths, and imports that are subpaths already', () => {
      expect(transformModule(`import { map } from 'es-toolkit/fp';`, '/app/main.js', OPTIONS).output).toBeNull();
      expect(transformModule(`import { exec } from 'es-toolkit/server';`, '/app/main.js', OPTIONS).output).toBeNull();
      expect(
        transformModule(`import { parse } from 'es-toolkit/query-string';`, '/app/main.js', OPTIONS).output
      ).toBeNull();
      expect(transformModule(`import { a } from 'es-toolkit/types';`, '/app/main.js', OPTIONS).output).toBeNull();
      expect(
        transformModule(`import { chunk } from 'es-toolkit/array/chunk';`, '/app/main.js', OPTIONS).output
      ).toBeNull();
      expect(
        transformModule(`import chunk from 'es-toolkit/compat/chunk';`, '/app/main.js', OPTIONS).output
      ).toBeNull();
    });
  });

  describe('subpathImports: false', () => {
    it('should only replace Lodash', () => {
      expect(
        transformModule(`import { chunk } from 'es-toolkit';\nimport { map } from 'lodash';`, '/app/main.js', {
          ...OPTIONS,
          subpathImports: false,
        }).output?.code
      ).toBe(`import { chunk } from 'es-toolkit';\nimport map from 'es-toolkit/compat/map';`);
    });
  });

  describe('lodash: false', () => {
    it('should only rewrite es-toolkit imports', () => {
      const { output, keptLodash } = transformModule(
        `import { chunk } from 'es-toolkit';\nimport { map, chain } from 'lodash';\nimport get from 'lodash/get';`,
        '/app/main.js',
        { ...OPTIONS, lodash: false }
      );

      expect(output?.code).toBe(
        `import { chunk } from 'es-toolkit/array/chunk';\nimport { map, chain } from 'lodash';\nimport get from 'lodash/get';`
      );
      expect(keptLodash).toEqual([]);
    });
  });
});
