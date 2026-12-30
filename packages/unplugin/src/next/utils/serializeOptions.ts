import type { Options } from '../../types/Options.ts';

export function serializeOptions(options: Options): unknown {
  // Next.js rejects loader options that JSON cannot hold, such as a RegExp or `undefined`.
  const json = JSON.stringify(options, (_, value) =>
    value instanceof RegExp ? { source: value.source, flags: value.flags } : value
  );

  return JSON.parse(json);
}
