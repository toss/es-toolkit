# es-toolkit LLM coding agent instructions

This file gives LLM coding agents the context they need to contribute to es-toolkit. Read it before making changes, and follow it together with [`.github/CONTRIBUTING.md`](./.github/CONTRIBUTING.md) (and its translations).

## Language

This is a global project with users speaking various languages. When producing non-code output (explanations, reviews, reports), respond in the user's preferred language.

## Project overview

es-toolkit is a modern, high-performance JavaScript utility library with a small bundle size and strong type annotations. It provides a curated set of utilities that are difficult to write with built-in JavaScript methods but are commonly needed in real-world projects, such as [`delay`](https://es-toolkit.dev/reference/promise/delay.html), [`windowed`](https://es-toolkit.dev/reference/array/windowed.html), [`keyBy`](https://es-toolkit.dev/reference/array/keyBy.html), [`mapValues`](https://es-toolkit.dev/reference/object/mapValues.html), [`camelCase`](https://es-toolkit.dev/reference/string/camelCase.html), and [`toSnakeCaseKeys`](https://es-toolkit.dev/reference/object/toSnakeCaseKeys.html).

The library is split into two entry points:

- **`es-toolkit`** — the strict, opinionated main library. Focused on the 85% use case with a simple interface, no complex options, and modern JavaScript semantics.
- **`es-toolkit/compat`** — a Lodash-compatible variant intended to make migration from Lodash easy. Compat is feature-complete; only behavior fixes against Lodash are accepted, not new functions.

es-toolkit is a zero-dependency library and ships with no runtime dependencies.

## Development environment

- **Primary environment**: Node.js v24 (see `.nvmrc` for the exact version)
- **Recommended editor**: Visual Studio Code
- **Package manager**: Yarn v6, installed via [Yarn Switch](https://v6.yarnpkg.com/concepts/switch). See [the package manager section in CONTRIBUTING.md](./.github/CONTRIBUTING.md#package-manager) for details.

To get started:

```bash
curl -sS https://repo.yarnpkg.com/install | bash # Install Yarn Switch, then restart your terminal
yarn install
```

Common commands:

```bash
# In packages/es-toolkit
yarn vitest run                   # Run all tests
yarn vitest run src/array/chunk   # Run tests for a specific function
yarn tsc --noEmit                 # Typecheck

# In the repository root
yarn lint                         # oxlint on every workspace (type-aware, see .oxlintrc.json in each one)
yarn format                       # oxfmt on the whole repository
yarn lint:docs                    # Compare reference doc translations with the English pages
```

## Repository structure

```
packages/es-toolkit/            The `es-toolkit` package
  src/
    {category}/{fn}.ts          Implementation for the main `es-toolkit` library
    {category}/{fn}.spec.ts     Unit tests (vitest)
    compat/{category}/{fn}.ts   Lodash-compatible variant under `es-toolkit/compat`
    index.ts                    Top-level barrel re-exports
    {category}/index.ts         Per-category barrel re-exports
  benchmarks/                   Vitest benchmark suite
  tests/types/                  Type tests comparing `es-toolkit/compat` with `@types/lodash` (run with `yarn workspace type-tests test`)
packages/unplugin/              The `@es-toolkit/unplugin` bundler plugin
  src/                          Implementation and tests. Build es-toolkit first with `yarn workspace es-toolkit build`
  fixtures/                     Apps for the bundler tests, which install the packed packages with npm (`yarn workspace @es-toolkit/unplugin test:integration`)
docs/
  reference/{category}/{fn}.md          English reference docs
  ko/reference/{category}/{fn}.md       Korean reference docs
  ja/reference/{category}/{fn}.md       Japanese reference docs
  zh_hans/reference/{category}/{fn}.md  Simplified Chinese reference docs
.github/CONTRIBUTING.md       Contribution guide (English / Korean / Simplified Chinese)
CHANGELOG.md                  User-facing changelog (updated by maintainers at release time)
```

Paths that start with `src/`, `benchmarks/`, or `tests/` in this file are relative to `packages/es-toolkit`.

Categories include `array`, `bigint`, `function`, `math`, `object`, `predicate`, `promise`, `set`, `string`, `util`, `error`, and `map`.

## Principles

es-toolkit values **performance**, **simplicity**, and **detailed documentation** over a wide surface area of features and options.

- **Performance**: every function should match or beat alternative libraries. New features must come with benchmarks. Above 10% we still weigh the gain against how modern and readable the code is; below 10% style always wins.
- **Simplicity**: provide the simplest interface for the 85% use case; do not add complex options for every edge case.
- **Don't reimplement modern JS**: skip functions that are already covered by built-ins (`Array.isArray`, `Number.isNaN`, `Math.min`, `typeof value === 'number'`, etc.) or by TC39 proposals at Stage 3 or above.
- **Accurate types**: match the inference behavior of TypeScript's `strict` mode.
- **Two entry points, two policies**: `es-toolkit` is the opinionated API; `es-toolkit/compat` mirrors Lodash for migration. Compat is feature-complete — only behavior fixes against Lodash are accepted, not new functions.
- **compat runs on Node.js 6**: `es-toolkit/compat` is published for Node.js 6+ (no transpilation or polyfills needed by users), so `src/compat/**` is limited to ES2015 built-ins and ES2015 syntax, plus `?.` and `??`, which the build lowers (enforced by ESLint). Do not change main-library files for compat: if a main-library file compat imports needs a newer built-in, add an ES2015 copy under `src/compat` instead. The `compat-node6` CI job runs the built package on a real Node.js 6.

For the full text, see [Section 1 of CONTRIBUTING.md](./.github/CONTRIBUTING.md#1-our-design-principles).

## Coding conventions

- Prefer `for` loops over `reduce`. Local mutability is fine, but don't reuse mutable state, such as a buffer, across iterations.
- Prefer built-in JavaScript over custom helpers (`Array.isArray()` over `isArray()`, `typeof value === 'string'` over `isString()`).
- Use short type parameter names: `T` for elements, `K` for keys, `E` for errors.
- Use `readonly T[]` for array parameters that are not mutated.
- Write detailed JSDoc with `@template`, `@param`, `@returns`, `@throws`, and `@example` blocks.
- In tests, call the function directly inside `it()` instead of using `it.each()`, `test.for()`, or `describe.each()`. ESLint enforces this in `*.spec.ts` files.

For the full text, see [Section 2 of CONTRIBUTING.md](./.github/CONTRIBUTING.md#2-coding-conventions).

The rules below apply to new code in every package, including tests and scripts. Where they differ from the code around them, don't rewrite that code just to follow them.

### Functions and flow

- Write a file so it reads top to bottom: the exported or entry function first, then its private helpers in the order they are called.
- Keep one flow in one function, even when it is long. Don't break a `switch` or a sequence of steps into many small functions, and don't fold three or four similar blocks into a callback or a config object; repeat them.
- Don't write private helpers shorter than six lines; write the expression where it is used. Split a function only when the result has named parts (one function per part), when recursion needs extra arguments (`{fn}Impl`), when two or more files use it, or for one I/O step worth a name.
- Don't declare functions inside functions, and don't let a helper capture the outer function's variables; pass state as arguments. The exception is a factory that builds and returns one function, like `debounce`.
- Private helpers don't take behavior as callback parameters. Return a value and let the caller branch on it.
- Helpers compute and return values. The entry function writes files, logs, and accumulates results. A function that returns a value doesn't also change outside state.
- Use `function` declarations. Use arrow functions only for short callbacks passed as arguments, like `x => x.name`.
- Return, `continue`, or `throw` early instead of using `else`. Compare with `== null` and `!= null` when `null` and `undefined` mean the same thing; keep `=== undefined` or `=== null` where the code treats them differently. Put a blank line after each step (a group of declarations, an `if` block, an `await`), and wrap `case` bodies in braces.
- Use `for...of` or an indexed `for` instead of `forEach`, too. Collect results with `push`.
- Check a missing or invalid value once, where it comes in, and return or throw. After that, work with the narrowed type instead of repeating `!= null` checks or passing `T | null` to the next function.
- Don't cover a case that can't happen with a default like `?? ''`; throw an `Error` that says what should have been there. Use a default only when its absence is normal, such as an option the user left out.
- Keep a module-level constant only when two or more places use it. Otherwise write the value where it is used, or name it with a local variable.
- Throw an error with a template string that names what is missing and where. Use the built-in class that fits (`TypeError`, `RangeError`, or `Error`), and in compat throw what Lodash throws. If every error a package throws needs the same treatment, make one error class named after the package instead of a `create...Error()` function.
- Prefer `await` to synchronous calls such as `execFileSync` and `readFileSync`, in tests and scripts too.
- Write multi-line strings with `dedent` instead of joining an array of lines with `'\n'`.

### Names and types

- A name says what the function returns: `toX` converts to X, `getX` reads X, `createX` or `generateX` builds X, and `isX`, `hasX`, `areX` return booleans. Name maps `{value}By{key}`, like `docById`. Avoid `...Of` and `print...` names, and verbs without an object such as `keep` or `move`.
- Don't abbreviate (`pendingArgs`, `resolvedPath`), and put units in names (`debounceMs`).
- A generic name like `Transformer`, `Handler`, or `Context` must have the signature that the name suggests. If the code does a specific job, put the job in the name (`LodashTransformer`).
- Don't put a bare noun flag like `lodash: boolean` in a `scope`, `options`, or `context` object, and don't pass flags down through layers. Leave the piece out of the list instead of switching it off. Keep the logic of one concern in one folder, and keep domain words out of the generic layer.
- A lower layer defines its own options type, and the upper layer extends it. A lower layer never imports the upper layer's types.
- When two values travel together through three or more function signatures, make them one interface (`interface ModuleEntity { id: string; code: string }`). Two values of the same kind being compared, like `isEqual(a, b)`, stay separate.
- Group options that share a prefix into objects (`exclude.files`, `exclude.functionNames`), and use the same shape in public options, internal options, tests, and docs.

### Comments

- Don't write JSDoc for non-exported declarations, local variables, or constants. A JSDoc that only restates the name is worse than none; exported functions get JSDoc that describes the behavior with an `@example`.
- A line comment states one fact that the code can't show, and only when removing it would lead the next person to a bug. Don't describe layers, folders, or file paths in comments; names and folders do that.

### Tests

- Name suites after the function (`describe('chunk')`), and tests `it('should ...')`.
- Build what a test needs inside each `it`. Don't use `beforeEach`, `afterEach`, `beforeAll`, or `afterAll`. When something needs cleanup, get it from a function that returns a disposable object and hold it with `using` or `await using`.
- Create temporary files and directories with `@fixture-kit/core` (`await using fixture = await Fixture.create({ ... })`), not with `fs.mkdtemp` and `fs.rm`.
- Separate arranging, acting, and asserting with blank lines.
- Give each distinct input its own `it`, and say in its title what is different, so that a failing test's name tells which case broke.
- Assign the result to a variable before `expect` when the expression puts a call and a property access together, as in `expect(getUser(id).name)`, or spans lines. A short call like `expect(chunk([1, 2, 3], 2))` can stay inline.
- To share assertions, add a matcher with `expect.extend`, one matcher per file, instead of writing `expectX()` or `assertX()` helpers.

## Development workflow

When adding or changing a function, follow this order:

1. **Add the implementation** under `src/{category}/{fn}.ts` (or `src/compat/{category}/{fn}.ts` for compat-only fixes). Re-export it from `src/{category}/index.ts` and `src/index.ts`.
2. **Add unit tests** with vitest in `src/{category}/{fn}.spec.ts`. Cover the happy path, edge cases (empty input, `null`/`undefined`, large input), and any Lodash-specific behavior in compat.
3. **Run the unit tests** in `packages/es-toolkit`:
   ```bash
   yarn vitest run src/{category}/{fn}
   ```
   Then run the full suite (`yarn vitest run`), `yarn lint`, and `yarn tsc --noEmit` before opening the PR.
4. **Add documentation in all four languages** under `docs/`:

   - `docs/reference/{category}/{fn}.md` (English)
   - `docs/ko/reference/{category}/{fn}.md` (Korean, 해요체)
   - `docs/ja/reference/{category}/{fn}.md` (Japanese)
   - `docs/zh_hans/reference/{category}/{fn}.md` (Simplified Chinese)

   See `docs/CLAUDE.md` for translation tables, and the [Writing Documentation section in CONTRIBUTING.md](./.github/CONTRIBUTING.md#5-writing-documentation) for the template and placeholder rules.

## Documentation standards

- Include JSDoc comments for every public API. Keep `@template`, `@param`, `@returns`, `@throws`, and `@example` up to date.
- Update the documentation whenever you change a public API. Keep all four language versions in sync — never leave one stale.
- Include realistic examples for new features. Prefer descriptive variable names over magic values so readers can infer the interface from the example.

## Pull request standards

Before opening a pull request, check [what we accept](./.github/CONTRIBUTING.md#41-what-we-accept). New functions need an accepted discussion first, performance work needs benchmark results, Lodash behavior fixes need a test that fails without the change, and refactoring-only changes are not accepted.

PR titles follow `<type>[function names]: <description>`. See [Section 4 of CONTRIBUTING.md](./.github/CONTRIBUTING.md#4-pull-requests) for the type list.

Use the following template for the PR body:

```markdown
## Summary

{Related issues if any}
{Concise summary}

## Changes

{Concise explanation of the code changes, in bullet points}

## Benchmark results

{Only for performance changes: benchmark output for `main` and for this branch. Remove this section otherwise.}
```

Do not paste test output into the PR body. CI runs the test suite on every pull request, so the results are already visible there. Benchmarks are the exception—nothing in CI runs them, so a performance change has to bring its own numbers.

Do not edit `CHANGELOG.md` in a pull request. Maintainers update it at every release. See [Changelog](#changelog).

## Adding dependencies

es-toolkit is a **zero-dependency** library. Do not add anything to `dependencies` or `peerDependencies`. This does not apply to `packages/unplugin`, which runs at build time. Only `devDependencies` are acceptable, and even there, prefer to avoid new packages unless they are clearly necessary for tooling.

## Changelog

[`CHANGELOG.md`](./CHANGELOG.md) is updated by maintainers at every release. **Do not edit it in pull requests**, even for user-facing changes; describe the change in the PR body instead.

Keep the file readable as a release notes document for users, not as a commit log. When preparing a release, follow these conventions:

- **Reverse chronological order** — newest version at the top.
- Each version is a heading: `## Version v{version}`, followed by a `Released on {date}.` line.
- Use `-` for list items. Wrap lines at roughly 80 columns and indent continuations with 4 spaces.
- Write **user-facing descriptions**: what changed, why it matters, and what users should do. Avoid implementation jargon.
- Reference PRs with `[#123]` markers inline. When a section has many references, you may add reference link definitions at the end of that section in the form `[#123]: https://github.com/toss/es-toolkit/pull/123`.
- For external contributors, credit them on the line: `[#123] by @username`.
- End each version section with a thank-you line:

  > We sincerely thank @username1, @username2, and @username3 for their contributions. We appreciate your great efforts!
