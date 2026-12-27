import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { createFileFilter } from './createFileFilter.ts';

describe('createFileFilter', () => {
  it('should include every file by default', () => {
    expect(createFileFilter()('/app/main.js')).toBe(true);
  });

  it('should take globs, from the current directory if they are relative', () => {
    const file = path.join(process.cwd(), 'src/main.js');

    expect(createFileFilter(['src/**'])(file)).toBe(true);
    expect(createFileFilter(['./src/*.js'])(file)).toBe(true);
    expect(createFileFilter(['**/main.js'])(file)).toBe(true);
    expect(createFileFilter([file])(file)).toBe(true);
    expect(createFileFilter(['main.js'])(file)).toBe(false);
    expect(createFileFilter(['**/node_modules/recharts/**'])('/a/node_modules/recharts/x.js')).toBe(true);
  });

  it('should prefer `exclude` over `include`', () => {
    expect(createFileFilter([/main/], [/main/])('/app/main.js')).toBe(false);
  });

  it('should give the same answer every time for a RegExp with the `g` flag', () => {
    const isIncluded = createFileFilter([/main/g]);

    expect(isIncluded('/app/main.js')).toBe(true);
    expect(isIncluded('/app/main.js')).toBe(true);
  });
});
