import type { SerializedPattern } from './SerializedPattern.ts';
import type { Options } from '../../types/Options.ts';

export interface SerializedOptions extends Omit<Options, 'include' | 'exclude'> {
  include?: SerializedPattern[];
  exclude?: SerializedPattern[];
}
