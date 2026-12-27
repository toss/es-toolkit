import type { Options } from '@es-toolkit/unplugin';

export interface BuildInput {
  root: string;
  entry: string;
  options: Options | false;
}
