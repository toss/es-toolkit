import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { createFileFilter } from './createFileFilter.ts';

describe('createFileFilter', () => {
  it('should include every file by default', () => {
    const isIncluded = createFileFilter();

    expect(isIncluded('/app/main.js')).toBe(true);
  });

  it('should read a relative glob from the current directory', () => {
    const isIncluded = createFileFilter(['src/**']);

    expect(isIncluded(path.join(process.cwd(), 'src/main.js'))).toBe(true);
  });

  it('should read a glob that starts with `./` from the current directory', () => {
    const isIncluded = createFileFilter(['./src/*.js']);

    expect(isIncluded(path.join(process.cwd(), 'src/main.js'))).toBe(true);
  });

  it('should not match a file name in another directory', () => {
    const isIncluded = createFileFilter(['main.js']);

    expect(isIncluded(path.join(process.cwd(), 'src/main.js'))).toBe(false);
  });

  it('should match a glob that starts with `**` in every directory', () => {
    const isIncluded = createFileFilter(['**/main.js', '**/node_modules/recharts/**']);

    expect(isIncluded(path.join(process.cwd(), 'src/main.js'))).toBe(true);
    expect(isIncluded('/a/node_modules/recharts/x.js')).toBe(true);
  });

  it('should take an absolute path', () => {
    const file = path.join(process.cwd(), 'src/main.js');
    const isIncluded = createFileFilter([file]);

    expect(isIncluded(file)).toBe(true);
  });

  it('should prefer `exclude` over `include`', () => {
    const isIncluded = createFileFilter([/main/], [/main/]);

    expect(isIncluded('/app/main.js')).toBe(false);
  });

  it('should give the same answer every time for a RegExp with the `g` flag', () => {
    const isIncluded = createFileFilter([/main/g]);

    expect(isIncluded('/app/main.js')).toBe(true);
    expect(isIncluded('/app/main.js')).toBe(true);
  });
});
