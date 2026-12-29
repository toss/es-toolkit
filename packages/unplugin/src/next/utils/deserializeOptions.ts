import type { Options } from '../../types/Options.ts';

export function deserializeOptions(options: unknown): Options {
  return JSON.parse(JSON.stringify(options), (_, value) =>
    typeof value?.source === 'string' && typeof value.flags === 'string' ? new RegExp(value.source, value.flags) : value
  );
}
