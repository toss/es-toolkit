import { toRelativePath } from './utils/toRelativePath.ts';

export function formatCompatObject(ids: Iterable<string>) {
  const lines = [...ids].map(x => `  ${toRelativePath(x)}`);

  return [
    '[@es-toolkit/unplugin] These files use the Lodash object as a value, as in `fn(_)` or `_[name]`. ' +
      'All of es-toolkit/compat is bundled for them, and functions that it does not support are `undefined`:',
    ...lines.sort(),
  ].join('\n');
}
