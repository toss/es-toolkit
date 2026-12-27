import path from 'node:path';
import picomatch from 'picomatch';
import type { FilePattern } from '../../types/FilePattern.ts';

export function createFileFilter(include: readonly FilePattern[] = [/^/], exclude: readonly FilePattern[] = []) {
  const included = toMatchers(include);
  const excluded = toMatchers(exclude);

  return function isIncluded(file: string) {
    return included.some(matches => matches(file)) && !excluded.some(matches => matches(file));
  };
}

function toMatchers(patterns: readonly FilePattern[]) {
  const root = `${process.cwd().replaceAll('\\', '/')}/`;
  const matchers: Array<(file: string) => boolean> = [];

  for (const pattern of patterns) {
    if (pattern instanceof RegExp) {
      // With the `g` or `y` flag, `test` starts from where the last match ended.
      const regExp = new RegExp(pattern.source, pattern.flags.replace(/[gy]/g, ''));
      matchers.push(file => regExp.test(file));
      continue;
    }

    if (path.isAbsolute(pattern) || pattern.startsWith('**')) {
      matchers.push(picomatch(pattern.replaceAll('\\', '/'), { dot: true }));
      continue;
    }

    const matches = picomatch(pattern.replace(/^\.\//, ''), { dot: true });
    matchers.push(file => file.startsWith(root) && matches(file.slice(root.length)));
  }

  return matchers;
}
