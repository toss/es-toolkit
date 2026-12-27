import fs from 'node:fs';
import path from 'node:path';

export function readScripts(directory: string) {
  return fs
    .readdirSync(directory, { recursive: true, encoding: 'utf8' })
    .filter(file => /\.[cm]?js$/.test(file))
    .map(file => fs.readFileSync(path.join(directory, file), 'utf8'))
    .join('\n');
}
