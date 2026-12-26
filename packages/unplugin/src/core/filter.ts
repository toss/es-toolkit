import path from 'node:path';
import picomatch from 'picomatch';
import type { FilePattern } from '../options.ts';

type Patterns = FilePattern | readonly FilePattern[] | undefined;

/**
 * Creates a function that checks whether a file is included and not excluded.
 *
 * @param include - Files to include. If it is not given, every file is included.
 * @param exclude - Files to exclude, even if they are included.
 * @returns A function that takes an absolute path with forward slashes.
 */
export function createFileFilter(include: Patterns, exclude: Patterns): (file: string) => boolean {
  const included = toMatchers(include);
  const excluded = toMatchers(exclude);

  return file =>
    !excluded.some(matches => matches(file)) && (include === undefined || included.some(matches => matches(file)));
}

function toMatchers(patterns: Patterns): Array<(file: string) => boolean> {
  if (patterns === undefined) {
    return [];
  }

  const list = typeof patterns === 'string' || patterns instanceof RegExp ? [patterns] : patterns;

  return list.map(pattern => {
    if (pattern instanceof RegExp) {
      // A new RegExp without the `g` and `y` flags does not remember where the last match ended.
      const regex = new RegExp(pattern.source, pattern.flags.replace(/[gy]/g, ''));
      return file => regex.test(file);
    }

    if (path.isAbsolute(pattern) || pattern.startsWith('**')) {
      return picomatch(pattern.replaceAll('\\', '/'), { dot: true });
    }

    const root = process.cwd().replaceAll('\\', '/');
    const matches = picomatch(pattern.replace(/^\.\//, ''), { dot: true });

    return file => file.startsWith(`${root}/`) && matches(file.slice(root.length + 1));
  });
}
