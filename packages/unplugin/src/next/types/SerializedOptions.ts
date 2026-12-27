import type { SerializedPattern } from './SerializedPattern.ts';
import type { Options } from '../../types/Options.ts';

export interface SerializedOptions extends Omit<Options, 'include' | 'exclude'> {
  include?: { files?: SerializedPattern[] };
  exclude?: { files?: SerializedPattern[]; functionNames?: readonly string[] };
}
