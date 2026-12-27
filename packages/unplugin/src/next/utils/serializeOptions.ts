import type { Options } from '../../types/Options.ts';
import type { SerializedOptions } from '../types/SerializedOptions.ts';

export function serializeOptions(options: Options): SerializedOptions {
  // Next.js rejects loader options that JSON cannot hold, such as a RegExp or `undefined`.
  const json = JSON.stringify(options, (_, value) =>
    value instanceof RegExp ? { source: value.source, flags: value.flags } : value
  );

  return JSON.parse(json);
}
