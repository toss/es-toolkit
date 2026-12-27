import { toRelativePath } from './utils/toRelativePath.ts';

export function formatKeptLodash(keptLodashById: Map<string, string[]>) {
  const lines = [...keptLodashById].map(([id, names]) => `  ${toRelativePath(id)}: ${names.join(', ')}`);

  return [
    '[@es-toolkit/unplugin] Lodash stays in the bundle, because es-toolkit/compat cannot replace this code:',
    ...lines.sort(),
  ].join('\n');
}
