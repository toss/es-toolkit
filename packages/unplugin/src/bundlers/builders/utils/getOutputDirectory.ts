import path from 'node:path';
import type { BuildInput } from '../types/BuildInput.ts';

export function getOutputDirectory({ root, options }: BuildInput) {
  return path.join(root, options === false ? 'out-original' : 'out');
}
