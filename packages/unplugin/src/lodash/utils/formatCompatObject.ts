import { toRelativePath } from './toRelativePath.ts';
import type { LodashUsage } from '../types/LodashUsage.ts';

export function formatCompatObject(modules: Array<[string, LodashUsage]>) {
  const lines = modules.map(([id]) => `  ${toRelativePath(id)}`);

  return [
    '[@es-toolkit/unplugin] These files use the Lodash object as a value, as in `fn(_)` or `_[name]`. ' +
      'All of es-toolkit/compat is bundled for them, and functions that it does not support are `undefined`:',
    ...lines.sort(),
  ].join('\n');
}
