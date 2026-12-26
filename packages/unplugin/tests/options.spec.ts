import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { Report } from '../src/core/report.ts';
import { deserializeOptions, serializeOptions } from '../src/core/serialize.ts';
import { createTransformer } from '../src/core/transformer.ts';
import type { Options } from '../src/index.ts';

const LODASH = `import { map } from 'lodash';`;
const BOTH = `import { chunk } from 'es-toolkit';\nimport { map } from 'lodash';`;

function transform(options: Options, code: string, id: string, scope = { lodash: true }): string {
  return createTransformer(options)(code, id, scope)?.output?.code ?? code;
}

describe('files that are rewritten', () => {
  it('replaces Lodash in dependencies, but leaves es-toolkit imports there', () => {
    expect(transform({}, BOTH, '/app/node_modules/recharts/index.js')).toBe(
      `import { chunk } from 'es-toolkit';\nimport map from 'es-toolkit/compat/map';`
    );
  });

  it('does not touch Lodash and es-toolkit themselves', () => {
    expect(transform({}, LODASH, '/app/node_modules/lodash/index.js')).toBe(LODASH);
    expect(transform({}, LODASH, '/app/node_modules/lodash-es/index.js')).toBe(LODASH);
    expect(transform({}, LODASH, '/app/node_modules/lodash.merge/index.js')).toBe(LODASH);
    expect(transform({}, LODASH, '/app/node_modules/es-toolkit/dist/index.js')).toBe(LODASH);
    expect(transform({}, LODASH, '/app/node_modules/.pnpm/lodash@4/node_modules/lodash/a.js')).toBe(LODASH);
    expect(transform({}, LODASH, '/app/node_modules/lodash-tools/index.js')).not.toBe(LODASH);
  });

  it('only rewrites es-toolkit imports when Lodash is turned off, as in the dev server of Vite', () => {
    expect(transform({}, BOTH, '/app/main.js', { lodash: false })).toBe(
      `import { chunk } from 'es-toolkit/array/chunk';\nimport { map } from 'lodash';`
    );
  });

  it('ignores the query of a module id', () => {
    expect(transform({}, LODASH, '/app/main.ts?v=123')).toBe(`import map from 'es-toolkit/compat/map';`);
  });
});

describe('include and exclude', () => {
  const onlySubpath = `import { chunk } from 'es-toolkit/array/chunk';\nimport { map } from 'lodash';`;

  it('only affect Lodash', () => {
    expect(transform({ exclude: /main/ }, BOTH, '/app/main.js')).toBe(onlySubpath);
    expect(transform({ include: /other/ }, BOTH, '/app/main.js')).toBe(onlySubpath);
    expect(transform({ include: /main/ }, BOTH, '/app/main.js')).not.toContain(`'lodash'`);
  });

  it('prefers `exclude` over `include`', () => {
    expect(transform({ include: /main/, exclude: /main/ }, BOTH, '/app/main.js')).toBe(onlySubpath);
  });

  it('takes globs, from the current directory if they are relative', () => {
    const file = path.join(process.cwd(), 'src/main.js');

    expect(transform({ exclude: 'src/**' }, BOTH, file)).toBe(onlySubpath);
    expect(transform({ exclude: ['./src/*.js'] }, BOTH, file)).toBe(onlySubpath);
    expect(transform({ exclude: '**/main.js' }, BOTH, file)).toBe(onlySubpath);
    expect(transform({ exclude: file }, BOTH, file)).toBe(onlySubpath);
    expect(transform({ exclude: 'main.js' }, BOTH, file)).not.toBe(onlySubpath);
    expect(transform({ exclude: '**/node_modules/recharts/**' }, LODASH, '/a/node_modules/recharts/x.js')).toBe(LODASH);
  });

  it('gives the same answer every time for a RegExp with the `g` flag', () => {
    const transformer = createTransformer({ exclude: /main/g });

    expect(transformer(LODASH, '/app/main.js', { lodash: true })?.output).toBeNull();
    expect(transformer(LODASH, '/app/main.js', { lodash: true })?.output).toBeNull();
  });
});

describe('serializeOptions', () => {
  it('survives JSON', () => {
    const options: Options = {
      subpathImports: false,
      include: ['src/**', /a\/b/i],
      exclude: /node_modules/,
      excludeFunctions: ['map'],
      onUnsupported: 'error',
    };

    expect(deserializeOptions(JSON.parse(JSON.stringify(serializeOptions(options))))).toEqual({
      ...options,
      exclude: [/node_modules/],
    });
    expect(serializeOptions({})).toEqual({});
  });
});

describe('Report', () => {
  const kept = { output: null, keptLodash: ['_.chain'], usesCompatObject: false };
  const compatObject = { output: null, keptLodash: [], usesCompatObject: true };
  const clean = { output: null, keptLodash: [], usesCompatObject: false };

  it('lists files once', () => {
    const report = new Report();

    report.add(path.join(process.cwd(), 'src/b.js'), kept);
    report.add(path.join(process.cwd(), 'src/a.js?v=1'), { ...kept, keptLodash: ['sortedUniq', 'tap'] });
    report.add(path.join(process.cwd(), 'src/c.js'), compatObject);

    const { errors, warnings } = report.flush('warn');

    expect(errors).toEqual([]);
    expect(warnings).toHaveLength(2);
    expect(warnings[0]).toContain('\n  src/a.js: sortedUniq, tap\n  src/b.js: _.chain');
    expect(warnings[1]).toContain('\n  src/c.js');
    expect(report.flush('warn').warnings).toEqual([]);
  });

  it('only fails for code that keeps Lodash', () => {
    const report = new Report();

    report.add('/app/a.js', compatObject);
    expect(report.flush('error')).toMatchObject({ errors: [], warnings: [expect.any(String)] });

    report.add('/app/b.js', kept);
    expect(report.flush('error').errors).toHaveLength(1);
    // The build has to keep failing until the code changes.
    expect(report.flush('error').errors).toHaveLength(1);

    report.add('/app/b.js', clean);
    expect(report.flush('error').errors).toEqual([]);
  });

  it('is silent with `ignore`', () => {
    const report = new Report();

    report.add('/app/a.js', kept);
    report.add('/app/b.js', compatObject);
    expect(report.flush('ignore')).toEqual({ errors: [], warnings: [] });
  });
});
