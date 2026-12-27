import type { FilePattern } from '../../types/FilePattern.ts';
import type { Options } from '../../types/Options.ts';
import type { SerializedOptions } from '../types/SerializedOptions.ts';
import type { SerializedPattern } from '../types/SerializedPattern.ts';

export function serializeOptions({ include, exclude, ...options }: Options): SerializedOptions {
  const serialized: SerializedOptions = { ...options };

  if (include != null) {
    serialized.include = serializePatterns(include);
  }

  if (exclude != null) {
    serialized.exclude = serializePatterns(exclude);
  }

  // Next.js rejects loader options that JSON cannot hold, such as a RegExp or `undefined`.
  return JSON.parse(JSON.stringify(serialized));
}

function serializePatterns(patterns: FilePattern | readonly FilePattern[]) {
  const result: SerializedPattern[] = [];

  for (const pattern of [patterns].flat()) {
    result.push(typeof pattern === 'string' ? pattern : { source: pattern.source, flags: pattern.flags });
  }

  return result;
}
