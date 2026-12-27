import path from 'node:path';
import { toFilePath } from '../../utils/toFilePath.ts';

export function toRelativePath(id: string) {
  const file = toFilePath(id);
  const relativePath = path.relative(process.cwd(), file).replaceAll('\\', '/');

  if (relativePath.startsWith('../../')) {
    return file;
  }

  return relativePath;
}
