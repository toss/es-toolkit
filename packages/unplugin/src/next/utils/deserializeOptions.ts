import type { FilePattern } from '../../types/FilePattern.ts';
import type { Options } from '../../types/Options.ts';
import type { SerializedOptions } from '../types/SerializedOptions.ts';
import type { SerializedPattern } from '../types/SerializedPattern.ts';

export function deserializeOptions({ include, exclude, ...options }: SerializedOptions): Options {
  return { ...options, include: deserializePatterns(include), exclude: deserializePatterns(exclude) };
}

function deserializePatterns(patterns: SerializedPattern[] | undefined) {
  if (patterns == null) {
    return undefined;
  }

  const result: FilePattern[] = [];

  for (const pattern of patterns) {
    result.push(typeof pattern === 'string' ? pattern : new RegExp(pattern.source, pattern.flags));
  }

  return result;
}
