import path from 'node:path';
import picomatch from 'picomatch';
import type { FilePattern } from '../../types/FilePattern.ts';

type FilePatterns = FilePattern | readonly FilePattern[];

export function createFileFilter(include: FilePatterns = /^/, exclude: FilePatterns = []) {
  const included = toMatchers(include);
  const excluded = toMatchers(exclude);

  return (file: string) => included.some(matches => matches(file)) && !excluded.some(matches => matches(file));
}

function toMatchers(patterns: FilePatterns) {
  const root = `${process.cwd().replaceAll('\\', '/')}/`;
  const matchers: Array<(file: string) => boolean> = [];

  for (const pattern of [patterns].flat()) {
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
