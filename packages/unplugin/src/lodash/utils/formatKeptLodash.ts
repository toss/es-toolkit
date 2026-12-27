import { toRelativePath } from './toRelativePath.ts';
import type { LodashUsage } from '../types/LodashUsage.ts';

export function formatKeptLodash(modules: Array<[string, LodashUsage]>) {
  const lines = modules.map(([id, { keptLodash }]) => `  ${toRelativePath(id)}: ${keptLodash.join(', ')}`);

  return [
    '[@es-toolkit/unplugin] Lodash stays in the bundle, because es-toolkit/compat cannot replace this code:',
    ...lines.sort(),
  ].join('\n');
}
