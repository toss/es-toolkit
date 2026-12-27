import { once } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { fetchPage } from './fetchPage.ts';
import { startNext } from './startNext.ts';
import { readScripts } from '../../utils/readScripts.ts';

export async function serveNext(root: string, args: string[], env: Record<string, string> = {}) {
  const port = 20_000 + Math.floor(Math.random() * 20_000);
  const url = `http://localhost:${port}/`;
  const { child, logs } = startNext(root, ['dev', '--port', String(port), ...args], {
    FIXTURE_DIST_DIR: '.next',
    ...env,
  });

  try {
    const page = await fetchPage(url, '<main');
    const code = readScripts(path.join(root, '.next'));
    const file = path.join(root, 'src/result.ts');

    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(`'a.b'),`, `'a.b') + _.size([1, 2, 3]),`));

    const changedPage = await fetchPage(url, '&quot;get&quot;:5');

    return { page, code, changedPage };
  } catch (error) {
    throw new Error(`The dev server failed:\n${logs.join('')}`, { cause: error });
  } finally {
    child.kill();
    await once(child, 'close');
  }
}
