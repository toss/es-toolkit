import type { Options } from '../../types/Options.ts';
import type { SerializedOptions } from '../types/SerializedOptions.ts';

export function deserializeOptions({ include, exclude, ...options }: SerializedOptions): Options {
  return {
    ...options,
    include: { files: include?.files?.map(x => (typeof x === 'string' ? x : new RegExp(x.source, x.flags))) },
    exclude: {
      files: exclude?.files?.map(x => (typeof x === 'string' ? x : new RegExp(x.source, x.flags))),
      functionNames: exclude?.functionNames,
    },
  };
}
