import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { Report } from './Report.ts';

const KEPT = { output: null, keptLodash: ['_.chain'], usesCompatObject: false };
const COMPAT_OBJECT = { output: null, keptLodash: [], usesCompatObject: true };
const CLEAN = { output: null, keptLodash: [], usesCompatObject: false };

describe('Report', () => {
  it('should list files once', () => {
    const report = new Report();

    report.addModule(path.join(process.cwd(), 'src/b.js'), KEPT);
    report.addModule(path.join(process.cwd(), 'src/a.js?v=1'), { ...KEPT, keptLodash: ['sortedUniq', 'tap'] });
    report.addModule(path.join(process.cwd(), 'src/c.js'), COMPAT_OBJECT);

    const { errors, warnings } = report.getMessages('warn');

    expect(errors).toEqual([]);
    expect(warnings).toHaveLength(2);
    expect(warnings[0]).toContain('\n  src/a.js: sortedUniq, tap\n  src/b.js: _.chain');
    expect(warnings[1]).toContain('\n  src/c.js');

    report.markAsShown();

    expect(report.getMessages('warn').warnings).toEqual([]);
  });

  it('should not fail for code that uses the default object of es-toolkit/compat', () => {
    const report = new Report();

    report.addModule('/app/a.js', COMPAT_OBJECT);

    expect(report.getMessages('error')).toMatchObject({ errors: [], warnings: [expect.any(String)] });
  });

  it('should keep failing until the code that keeps Lodash changes', () => {
    const report = new Report();

    report.addModule('/app/b.js', KEPT);
    expect(report.getMessages('error').errors).toHaveLength(1);

    report.markAsShown();
    expect(report.getMessages('error').errors).toHaveLength(1);

    report.addModule('/app/b.js', CLEAN);
    expect(report.getMessages('error').errors).toEqual([]);
  });

  it('should be silent with `ignore`', () => {
    const report = new Report();

    report.addModule('/app/a.js', KEPT);
    report.addModule('/app/b.js', COMPAT_OBJECT);

    expect(report.getMessages('ignore')).toEqual({ errors: [], warnings: [] });
  });
});
