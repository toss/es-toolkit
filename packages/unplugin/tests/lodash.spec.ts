import { describe, expect, it } from 'vitest';
import { rewrite, transform } from './utils/rewrite.ts';

describe('named imports from Lodash', () => {
  it('moves each function to its subpath', () => {
    expect(rewrite(`import { isEqual, get as g } from 'lodash';`)).toBe(
      `import isEqual from 'es-toolkit/compat/isEqual'; import g from 'es-toolkit/compat/get';`
    );
    expect(rewrite(`import { isEqual, get as g } from "lodash-es"`)).toBe(
      `import isEqual from 'es-toolkit/compat/isEqual'; import g from 'es-toolkit/compat/get';`
    );
  });

  it('leaves only the unsupported functions in Lodash, and reports them', () => {
    const { output, keptLodash } = transform(`import { sortedUniq, uniq } from 'lodash';\nsortedUniq(uniq([1]));`);

    expect(output?.code).toBe(
      `import uniq from 'es-toolkit/compat/uniq'; import { sortedUniq } from 'lodash';\nsortedUniq(uniq([1]));`
    );
    expect(keptLodash).toEqual(['sortedUniq']);
  });

  it('does not touch a declaration without supported functions', () => {
    const { output, keptLodash } = transform(`import { chain, tap as t } from 'lodash'; chain(1); t(1);`);

    expect(output).toBeNull();
    expect(keptLodash).toEqual(['chain', 'tap']);
  });

  it('maps functions without a subpath to the function they are an alias of', () => {
    expect(rewrite(`import { entries, entriesIn } from 'lodash';`)).toBe(
      `import entries from 'es-toolkit/compat/toPairs'; import entriesIn from 'es-toolkit/compat/toPairsIn';`
    );
  });

  it('reads multi-line imports, comments, and string names', () => {
    expect(rewrite(`import {\n  isEqual, // compare\n  'get' as g,\n} from 'lodash';\nfoo();`)).toBe(
      `import isEqual from 'es-toolkit/compat/isEqual'; import g from 'es-toolkit/compat/get';\nfoo();`
    );
  });

  it('handles a default import next to named imports', () => {
    expect(rewrite(`import _, { uniq } from 'lodash';\n_.map(uniq([1]));`)).toBe(
      `import __esToolkit_map from 'es-toolkit/compat/map'; import uniq from 'es-toolkit/compat/uniq';\n__esToolkit_map(uniq([1]));`
    );
    expect(rewrite(`import _, { uniq } from 'lodash';\n_.chain(uniq([1]));`)).toBe(
      `import uniq from 'es-toolkit/compat/uniq'; import _ from 'lodash';\n_.chain(uniq([1]));`
    );
  });

  it('does not touch text that only looks like an import', () => {
    const code = `// import { isEqual } from 'lodash';\nconst text = "import _ from 'lodash'";`;

    expect(transform(code).output).toBeNull();
    expect(transform(code).keptLodash).toEqual([]);
  });

  it('keeps offsets right after non-ASCII characters', () => {
    expect(rewrite(`const text = '한글 😀';\nimport _ from 'lodash';\n_.map([text]);`)).toBe(
      `const text = '한글 😀';\nimport __esToolkit_map from 'es-toolkit/compat/map';\n__esToolkit_map([text]);`
    );
  });
});

describe('the `_` object', () => {
  it('rewrites member access of a default import', () => {
    expect(rewrite(`import _ from 'lodash';\n_.isEqual(1, 2); _.isEqual(3, 4); _.get({}, 'a');`)).toBe(
      `import __esToolkit_isEqual from 'es-toolkit/compat/isEqual'; import __esToolkit_get from 'es-toolkit/compat/get';\n` +
        `__esToolkit_isEqual(1, 2); __esToolkit_isEqual(3, 4); __esToolkit_get({}, 'a');`
    );
  });

  it('rewrites member access of a namespace import', () => {
    expect(rewrite(`import * as L from 'lodash-es';\nL.chunk([1], 1);`)).toBe(
      `import __esToolkit_chunk from 'es-toolkit/compat/chunk';\n__esToolkit_chunk([1], 1);`
    );
  });

  it('rewrites `default` imported by name', () => {
    expect(rewrite(`import { default as _ } from 'lodash';\n_.chunk([1], 1);`)).toBe(
      `import __esToolkit_chunk from 'es-toolkit/compat/chunk';\n__esToolkit_chunk([1], 1);`
    );
  });

  it('rewrites string access, optional access, and nested members', () => {
    expect(
      rewrite(`import _ from 'lodash';\n_['map']([1]); _?.map?.([1]); _.memoize.Cache; [1].map(_.identity);`)
    ).toBe(
      `import __esToolkit_map from 'es-toolkit/compat/map'; import __esToolkit_memoize from 'es-toolkit/compat/memoize'; import __esToolkit_identity from 'es-toolkit/compat/identity';\n` +
        `__esToolkit_map([1]); __esToolkit_map?.([1]); __esToolkit_memoize.Cache; [1].map(__esToolkit_identity);`
    );
  });

  it('adds a suffix when the generated name is taken', () => {
    expect(rewrite(`import _ from 'lodash';\nconst __esToolkit_map = 1;\n_.map([__esToolkit_map]);`)).toBe(
      `import __esToolkit_map_1 from 'es-toolkit/compat/map';\nconst __esToolkit_map = 1;\n__esToolkit_map_1([__esToolkit_map]);`
    );
  });

  it('shares one import between two names for the same library', () => {
    expect(rewrite(`import _ from 'lodash';\nimport * as L from 'lodash-es';\n_.map([]); L.map([]);`)).toBe(
      `import __esToolkit_map from 'es-toolkit/compat/map';\n;\n__esToolkit_map([]); __esToolkit_map([]);`
    );
  });

  it('removes an import that is not used', () => {
    expect(rewrite(`foo()\nimport _ from 'lodash'\n(bar)()`)).toBe(`foo()\n;\n(bar)()`);
  });
});

describe('scopes', () => {
  it('does not mix up `_` with a parameter or a variable of the same name', () => {
    expect(
      rewrite(
        `import _ from 'lodash';\n` +
          `_.map([1], _ => _.name);\n` +
          `function a(_) { return _(1); }\n` +
          `function b() { { let _ = {}; _.chain; } return _.get({}, 'a'); }\n` +
          `try {} catch (_) { _.chain(); }\n` +
          `for (const _ of []) { _(); }\n` +
          `const c = function _() { return _.chain; };\n` +
          `const d = class _ { static x = _.chain; };\n` +
          `const e = ({ _ }, [f = _]) => _.chain;`
      )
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

  it('treats a hoisted `var` as the variable of the whole function', () => {
    expect(rewrite(`import _ from 'lodash';\nfunction f() { _.chain; if (1) { var _ = {}; } }\n_.map([]);`)).toBe(
      `import __esToolkit_map from 'es-toolkit/compat/map';\nfunction f() { _.chain; if (1) { var _ = {}; } }\n__esToolkit_map([]);`
    );
  });

  it('reads the outer variable in a default parameter', () => {
    expect(rewrite(`import _ from 'lodash';\nfunction f(a = _.noop) { var _ = 1; return _; }`)).toBe(
      `import __esToolkit_noop from 'es-toolkit/compat/noop';\nfunction f(a = __esToolkit_noop) { var _ = 1; return _; }`
    );
  });

  it('ignores property names, labels, and object keys', () => {
    expect(
      rewrite(`import _ from 'lodash';\n_: for (;;) { break _; }\nx._; ({ _: 1 }); class A { _() {} _ = _.noop; }`)
    ).toBe(
      `import __esToolkit_noop from 'es-toolkit/compat/noop';\n_: for (;;) { break _; }\nx._; ({ _: 1 }); class A { _() {} _ = __esToolkit_noop; }`
    );
  });
});

describe('`_` as a placeholder', () => {
  it('replaces placeholder arguments with the placeholder of the function', () => {
    expect(rewrite(`import _ from 'lodash';\n_.partial(f, _, 2);`)).toBe(
      `import __esToolkit_partial from 'es-toolkit/compat/partial';\n__esToolkit_partial(f, __esToolkit_partial.placeholder, 2);`
    );
    expect(rewrite(`import _ from 'lodash';\n_.partialRight(f, _, 2);`)).toBe(
      `import __esToolkit_partialRight from 'es-toolkit/compat/partialRight';\n__esToolkit_partialRight(f, __esToolkit_partialRight.placeholder, 2);`
    );
    expect(rewrite(`import _ from 'lodash';\n_.bind(f, null, _, 2);`)).toBe(
      `import __esToolkit_bind from 'es-toolkit/compat/bind';\n__esToolkit_bind(f, null, __esToolkit_bind.placeholder, 2);`
    );
    expect(rewrite(`import _ from 'lodash';\n_.bindKey(o, 'f', _, 2);`)).toBe(
      `import __esToolkit_bindKey from 'es-toolkit/compat/bindKey';\n__esToolkit_bindKey(o, 'f', __esToolkit_bindKey.placeholder, 2);`
    );
    expect(rewrite(`import _ from 'lodash';\n_.curry(f)(_, 2)(1);`)).toBe(
      `import __esToolkit_curry from 'es-toolkit/compat/curry';\n__esToolkit_curry(f)(__esToolkit_curry.placeholder, 2)(1);`
    );
    expect(rewrite(`import _ from 'lodash';\n_.curryRight(f)(1)(_, 2);`)).toBe(
      `import __esToolkit_curryRight from 'es-toolkit/compat/curryRight';\n__esToolkit_curryRight(f)(1)(__esToolkit_curryRight.placeholder, 2);`
    );
  });

  it('works for a namespace import and for `require`', () => {
    expect(rewrite(`import * as _ from 'lodash';\n_.partial(f, _, 2);`)).toBe(
      `import __esToolkit_partial from 'es-toolkit/compat/partial';\n__esToolkit_partial(f, __esToolkit_partial.placeholder, 2);`
    );
    expect(rewrite(`const _ = require('lodash');\n_.partial(f, _, 2);`)).toBe(
      `const __esToolkit_partial = require('es-toolkit/compat/partial');\n__esToolkit_partial(f, __esToolkit_partial.placeholder, 2);`
    );
  });

  it('does not take the `this` argument of `bind` for a placeholder', () => {
    const { output, usesCompatObject } = transform(`import _ from 'lodash';\n_.bind(f, _);`);

    expect(output?.code).toBe(`import _ from 'es-toolkit/compat';\n_.bind(f, _);`);
    expect(usesCompatObject).toBe(true);
  });
});

describe('`_` in ways that need Lodash', () => {
  function expectKept(code: string, reasons: string[]): void {
    const { output, keptLodash, usesCompatObject } = transform(code);

    expect(output).toBeNull();
    expect(keptLodash).toEqual(reasons);
    expect(usesCompatObject).toBe(false);
  }

  it('keeps Lodash when `_` is called', () => {
    expectKept(`import _ from 'lodash';\n_([1]).map(f).value(); _.map([]);`, ['_(…)']);
    expectKept(`import _ from 'lodash';\nnew _([1]);`, ['_(…)']);
    expectKept(`const _ = require('lodash');\n_([1]).map(f).value();`, ['_(…)']);
  });

  it('keeps Lodash when an unsupported member is used', () => {
    expectKept(`import _ from 'lodash';\n_.chain([1]); _.map([]);`, ['_.chain']);
    expectKept(`import _ from 'lodash';\n_.mixin({});`, ['_.mixin']);
    expectKept(`import _ from 'lodash';\nconsole.log(_.VERSION);`, ['_.VERSION']);
    expectKept(`import * as _ from 'lodash';\n_.tap(1, f); _.thru(1, f);`, ['_.tap', '_.thru']);
  });

  it('keeps Lodash even if `_` is also used as a value', () => {
    expectKept(`import _ from 'lodash';\nfn(_); _.chain([1]);`, ['_.chain']);
  });

  it('keeps Lodash when an unsupported member is destructured', () => {
    expectKept(`import _ from 'lodash';\nconst { chain, map } = _;`, ['_.chain']);
  });

  it('keeps Lodash when it is changed', () => {
    expectKept(`import _ from 'lodash';\n_.map = f;`, ['_.map = …']);
    expectKept(`import _ from 'lodash';\ndelete _.map;`, ['_.map = …']);
    expectKept(`let _ = require('lodash');\n_ = f;`, ['_ = …']);
  });
});

describe('`_` as a value', () => {
  function expectCompatObject(code: string, expected: string): void {
    const { output, keptLodash, usesCompatObject } = transform(code);

    expect(output?.code).toBe(expected);
    expect(keptLodash).toEqual([]);
    expect(usesCompatObject).toBe(true);
  }

  it('uses the default object of es-toolkit/compat, and leaves member access alone', () => {
    expectCompatObject(
      `import _ from 'lodash';\nfn(_); _.isEqual(1, 2);`,
      `import _ from 'es-toolkit/compat';\nfn(_); _.isEqual(1, 2);`
    );
    expectCompatObject(`import _ from 'lodash';\n_[name]();`, `import _ from 'es-toolkit/compat';\n_[name]();`);
    expectCompatObject(`import _ from 'lodash';\n({ ..._ });`, `import _ from 'es-toolkit/compat';\n({ ..._ });`);
    expectCompatObject(`import _ from 'lodash';\n({ _ });`, `import _ from 'es-toolkit/compat';\n({ _ });`);
    expectCompatObject(`import _ from 'lodash';\nexport { _ };`, `import _ from 'es-toolkit/compat';\nexport { _ };`);
    expectCompatObject(
      `import _ from 'lodash';\nconst { map } = _;`,
      `import _ from 'es-toolkit/compat';\nconst { map } = _;`
    );
  });

  it('turns a namespace import into a default import', () => {
    expectCompatObject(`import * as _ from 'lodash';\nfn(_);`, `import _ from 'es-toolkit/compat';\nfn(_);`);
  });

  it('reads `default` with `require`', () => {
    expectCompatObject(
      `const _ = require('lodash');\nfn(_);`,
      `const _ = require('es-toolkit/compat').default;\nfn(_);`
    );
    expectCompatObject(`export const _ = require('lodash');`, `export const _ = require('es-toolkit/compat').default;`);
  });

  it('moves named imports of the same declaration to subpaths', () => {
    expectCompatObject(
      `import _, { map } from 'lodash';\nfn(_, map);`,
      `import _ from 'es-toolkit/compat'; import map from 'es-toolkit/compat/map';\nfn(_, map);`
    );
  });
});

describe('modules that hold one Lodash function', () => {
  it('rewrites `lodash/{function}`', () => {
    expect(rewrite(`import isEqual from 'lodash/isEqual';`)).toBe(`import isEqual from 'es-toolkit/compat/isEqual';`);
    expect(rewrite(`import isEqual from 'lodash/isEqual.js';`)).toBe(
      `import isEqual from 'es-toolkit/compat/isEqual';`
    );
    expect(rewrite(`import isEqual from "lodash-es/isEqual";`)).toBe(
      `import isEqual from "es-toolkit/compat/isEqual";`
    );
    expect(rewrite(`import isEqual from 'lodash-es/isEqual.js';`)).toBe(
      `import isEqual from 'es-toolkit/compat/isEqual';`
    );
    expect(rewrite(`import { default as eq } from 'lodash/isEqual';`)).toBe(
      `import { default as eq } from 'es-toolkit/compat/isEqual';`
    );
    expect(rewrite(`import toPairs from 'lodash/entries';`)).toBe(`import toPairs from 'es-toolkit/compat/toPairs';`);
    expect(rewrite(`export { default as isEqual } from 'lodash/isEqual';`)).toBe(
      `export { default as isEqual } from 'es-toolkit/compat/isEqual';`
    );
  });

  it('rewrites `lodash.{function}`', () => {
    expect(rewrite(`import isEqual from 'lodash.isequal';`)).toBe(`import isEqual from 'es-toolkit/compat/isEqual';`);
    expect(rewrite(`import cloneDeep from 'lodash.clonedeep';`)).toBe(
      `import cloneDeep from 'es-toolkit/compat/cloneDeep';`
    );
  });

  it('turns a namespace that is used as the function into a default import', () => {
    expect(rewrite(`import * as debounce from 'lodash/debounce';\ndebounce(f);`)).toBe(
      `import debounce from 'es-toolkit/compat/debounce';\ndebounce(f);`
    );
    expect(rewrite(`import * as ns from 'lodash/debounce';\nns.default(f);`)).toBe(
      `import * as ns from 'es-toolkit/compat/debounce';\nns.default(f);`
    );
  });

  it('rewrites a dynamic import of one function', () => {
    expect(rewrite(`const { default: get } = await import('lodash/get');`)).toBe(
      `const { default: get } = await import('es-toolkit/compat/get');`
    );
  });

  it('keeps names that the subpath does not export', () => {
    const { output, keptLodash } = transform(`import partial, { placeholder } from 'lodash/partial';`);

    expect(output).toBeNull();
    expect(keptLodash).toEqual(['lodash/partial']);
  });
});

describe('require', () => {
  it('replaces the string of `lodash/{function}` and `lodash.{function}` anywhere', () => {
    expect(rewrite(`var isEqual = require('lodash/isEqual');`)).toBe(
      `var isEqual = require('es-toolkit/compat/isEqual');`
    );
    expect(rewrite(`function f() { return interop(require("lodash.isequal")).default(1, 2); }`)).toBe(
      `function f() { return interop(require("es-toolkit/compat/isEqual")).default(1, 2); }`
    );
  });

  it('requires each destructured function on its own', () => {
    expect(rewrite(`const { isEqual, get: read } = require('lodash');`)).toBe(
      `const isEqual = require('es-toolkit/compat/isEqual'), read = require('es-toolkit/compat/get');`
    );
    expect(rewrite(`function f() { var a = 1, { map } = require('lodash'), b = 2; }`)).toBe(
      `function f() { var a = 1, map = require('es-toolkit/compat/map'), b = 2; }`
    );
  });

  it('leaves unsupported functions in Lodash', () => {
    const { output, keptLodash } = transform(`const { sortedUniq, uniq } = require('lodash');`);

    expect(output?.code).toBe(`const uniq = require('es-toolkit/compat/uniq'), { sortedUniq } = require('lodash');`);
    expect(keptLodash).toEqual(['sortedUniq']);
  });

  it('keeps a pattern with rest or computed names', () => {
    const { output, keptLodash } = transform(`const { map, ...rest } = require('lodash');`);

    expect(output).toBeNull();
    expect(keptLodash).toEqual([`{ map, ...rest } = require('lodash')`]);
  });

  it('rewrites `_` like an import', () => {
    expect(rewrite(`const _ = require('lodash');\n_.map(_.get({}, 'a'));`)).toBe(
      `const __esToolkit_map = require('es-toolkit/compat/map'), __esToolkit_get = require('es-toolkit/compat/get');\n` +
        `__esToolkit_map(__esToolkit_get({}, 'a'));`
    );
    expect(rewrite(`var a = 1, _ = require('lodash'), b = _.now();`)).toBe(
      `var a = 1, __esToolkit_now = require('es-toolkit/compat/now'), b = __esToolkit_now();`
    );
  });

  it('rewrites code compiled by TypeScript', () => {
    expect(rewrite(`var lodash_1 = require("lodash");\n(0, lodash_1.isEqual)(1, 2);`)).toBe(
      `var __esToolkit_isEqual = require('es-toolkit/compat/isEqual');\n(0, __esToolkit_isEqual)(1, 2);`
    );
  });

  it('gives each variable its own names', () => {
    expect(
      rewrite(
        `function f() { var _ = require('lodash'); return _.map; }\nfunction g() { var _ = require('lodash'); return _.map; }`
      )
    ).toBe(
      `function f() { var __esToolkit_map = require('es-toolkit/compat/map'); return __esToolkit_map; }\n` +
        `function g() { var __esToolkit_map_1 = require('es-toolkit/compat/map'); return __esToolkit_map_1; }`
    );
  });

  it('removes a variable that is not used', () => {
    expect(rewrite(`var _ = require('lodash');\nfoo();`)).toBe(`;\nfoo();`);
    expect(rewrite(`var a = 1, _ = require('lodash');`)).toBe(`var a = 1, _ = undefined;`);
  });

  it('rewrites a member of the call', () => {
    expect(rewrite(`module.exports = require('lodash').isEqual;`)).toBe(
      `module.exports = require('es-toolkit/compat/isEqual');`
    );
  });

  it('keeps `require` in a place where the use of Lodash is unknown', () => {
    const { output, keptLodash } = transform(`module.exports = factory(require('lodash'));`);

    expect(output).toBeNull();
    expect(keptLodash).toEqual([`require('lodash')`]);
  });

  it('ignores a local function named `require`', () => {
    const { output, keptLodash } = transform(`(function (require, module) { require('lodash/isEqual'); })(a, b);`);

    expect(output).toBeNull();
    expect(keptLodash).toEqual([]);
  });

  it('parses a CommonJS file that returns at the top level', () => {
    expect(rewrite(`if (x) return;\nrequire('lodash/map');`)).toBe(`if (x) return;\nrequire('es-toolkit/compat/map');`);
  });
});

describe('re-exports', () => {
  it('moves each function to its subpath', () => {
    expect(rewrite(`export { isEqual } from 'lodash';`)).toBe(
      `export { default as isEqual } from 'es-toolkit/compat/isEqual';`
    );
    expect(rewrite(`export { isEqual as eq, get as default } from 'lodash';`)).toBe(
      `export { default as eq } from 'es-toolkit/compat/isEqual'; export { default } from 'es-toolkit/compat/get';`
    );
  });

  it('leaves unsupported functions in Lodash', () => {
    const { output, keptLodash } = transform(`export { chain, map } from 'lodash';`);

    expect(output?.code).toBe(
      `export { default as map } from 'es-toolkit/compat/map'; export { chain } from 'lodash';`
    );
    expect(keptLodash).toEqual(['chain']);
  });

  it('treats a re-exported `_` as a value', () => {
    const { output, usesCompatObject } = transform(`export { default as _ } from 'lodash';`);

    expect(output?.code).toBe(`export { default as _ } from 'es-toolkit/compat';`);
    expect(usesCompatObject).toBe(true);
  });
});

describe('code that stays in Lodash with a report', () => {
  function expectKept(code: string, reasons: string[]): void {
    const { output, keptLodash } = transform(code);

    expect(output).toBeNull();
    expect(keptLodash).toEqual(reasons);
  }

  it('keeps `export *`, dynamic imports, and dynamic `require`', () => {
    expectKept(`export * from 'lodash';`, [`export * from 'lodash'`]);
    expectKept(`export * as _ from 'lodash';`, [`export * as _ from 'lodash'`]);
    expectKept(`const _ = await import('lodash');`, [`import('lodash')`]);
    expectKept(`const name = 'lodash'; require(name);`, [`require(name)`]);
    expectKept('require(`lodash/${name}`);', ['require(`lodash/${name}`)']);
  });

  it('does not report `require` of a name that has nothing to do with Lodash', () => {
    expectKept(`const text = 'lodash'; const name = './a'; require(name); require(other);`, []);
  });

  it('keeps `lodash/fp`, internal modules, and unsupported functions', () => {
    expectKept(`import fp from 'lodash/fp';`, ['lodash/fp']);
    expectKept(`import map from 'lodash/fp/map';`, ['lodash/fp/map']);
    expectKept(`const baseGet = require('lodash/_baseGet');`, ['lodash/_baseGet']);
    expectKept(`import chain from 'lodash/chain';`, ['lodash/chain']);
    expectKept(`import sortedUniq from 'lodash.sorteduniq';`, ['lodash.sorteduniq']);
  });

  it('does not touch packages with similar names', () => {
    expectKept(`import a from 'lodash-webpack-plugin'; import b from './lodash'; import c from 'lodashes';`, []);
  });

  it('reports a file that cannot be parsed', () => {
    expectKept(`import _ from 'lodash'; const x: number = 1;`, ['(the file could not be parsed)']);
    expect(transform(`<script>import _ from 'lodash'</script>`, { id: '/app/App.vue' }).keptLodash).toEqual([
      '(the file is not compiled yet: put this plugin after the one that compiles it)',
    ]);
  });
});

describe('TypeScript and JSX', () => {
  const id = '/app/main.ts';

  it('does not touch types', () => {
    const code =
      `import type { DebouncedFunc } from 'lodash';\n` +
      `import type _ from 'lodash';\n` +
      `type Lodash = typeof import('lodash');`;

    expect(transform(code, { id }).output).toBeNull();
    expect(transform(code, { id }).keptLodash).toEqual([]);
  });

  it('leaves type specifiers in a type-only import', () => {
    expect(rewrite(`import { debounce, type DebouncedFunc } from 'lodash';`, { id })).toBe(
      `import debounce from 'es-toolkit/compat/debounce'; import type { DebouncedFunc } from 'lodash';`
    );
  });

  it('does not report names that are only used as types', () => {
    const { output, keptLodash } = transform(
      `import { debounce, DebouncedFunc } from 'lodash';\nconst f: DebouncedFunc<any> = debounce(g);`,
      { id }
    );

    expect(output?.code).toBe(
      `import debounce from 'es-toolkit/compat/debounce'; import type { DebouncedFunc } from 'lodash';\nconst f: DebouncedFunc<any> = debounce(g);`
    );
    expect(keptLodash).toEqual([]);
  });

  it('ignores types when it looks at how `_` is used', () => {
    expect(
      rewrite(`import _ from 'lodash';\nlet a: _.Dictionary<string>, b: typeof _;\n_.map(a as _.List<any>);`, { id })
    ).toBe(
      `import __esToolkit_map from 'es-toolkit/compat/map';\nlet a: _.Dictionary<string>, b: typeof _;\n__esToolkit_map(a as _.List<any>);`
    );
  });

  it('sees through type assertions', () => {
    expect(rewrite(`import _ from 'lodash';\n(_ as any).partial(f, _ as any, 2); _!.map([]);`, { id })).toBe(
      `import __esToolkit_partial from 'es-toolkit/compat/partial'; import __esToolkit_map from 'es-toolkit/compat/map';\n` +
        `__esToolkit_partial(f, __esToolkit_partial.placeholder, 2); __esToolkit_map([]);`
    );
    expect(transform(`import _ from 'lodash';\n(_ as any).chain([1]);`, { id }).keptLodash).toEqual(['_.chain']);
  });

  it('rewrites `import = require()` of one function', () => {
    expect(rewrite(`import isEqual = require('lodash/isEqual');`, { id: '/app/main.cts' })).toBe(
      `import isEqual = require('es-toolkit/compat/isEqual');`
    );
    expect(transform(`import _ = require('lodash');`, { id: '/app/main.cts' }).keptLodash).toEqual([
      `import = require('lodash')`,
    ]);
  });

  it('parses JSX in `.js` and `.tsx` files', () => {
    const code = `import _ from 'lodash';\nexport default () => <a b={_.noop}>{_.map([])}</a>;`;
    const expected = `import __esToolkit_noop from 'es-toolkit/compat/noop'; import __esToolkit_map from 'es-toolkit/compat/map';\nexport default () => <a b={__esToolkit_noop}>{__esToolkit_map([])}</a>;`;

    expect(rewrite(code)).toBe(expected);
    expect(rewrite(code, { id: '/app/main.tsx' })).toBe(expected);
  });
});

describe('excludeFunctions', () => {
  const excludeFunctions = new Set(['cloneDeep']);

  it('leaves the functions in Lodash without a report', () => {
    const { output, keptLodash } = transform(`import { cloneDeep, map } from 'lodash';\ncloneDeep(map([]));`, {
      excludeFunctions,
    });

    expect(output?.code).toBe(
      `import map from 'es-toolkit/compat/map'; import { cloneDeep } from 'lodash';\ncloneDeep(map([]));`
    );
    expect(keptLodash).toEqual([]);
  });

  it('applies to every way to import a function', () => {
    const code =
      `import _ from 'lodash';\nimport a from 'lodash/cloneDeep';\nimport b from 'lodash.clonedeep';\n` +
      `const { cloneDeep } = require('lodash');\n_.cloneDeep(_.map([]));`;

    expect(transform(code, { excludeFunctions }).output).toBeNull();
    expect(transform(code, { excludeFunctions }).keptLodash).toEqual([]);
  });
});

describe('source maps', () => {
  it('includes the original file', () => {
    const code = `import _ from 'lodash';\n_.map([]);`;
    const map = transform(code).output!.map;

    expect(map.sources).toEqual(['/app/main.js']);
    expect(map.sourcesContent).toEqual([code]);
  });
});
