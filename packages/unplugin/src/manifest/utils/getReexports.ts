import fs from 'node:fs';
import { getSpecifierName } from '../../utils/getSpecifierName.ts';
import { parseModule } from '../../utils/parseModule.ts';

export function getReexports(file: string) {
  const program = parseModule({ id: file, code: fs.readFileSync(file, 'utf8') })?.program;
  const importByLocalName = new Map<string, { imported: string; source: string }>();
  const reexports: Array<{ exported: string; imported: string; source: string }> = [];

  for (const statement of program?.body ?? []) {
    if (statement.type === 'ImportDeclaration') {
      for (const { type, local, imported } of statement.specifiers) {
        if (type === 'ImportSpecifier') {
          importByLocalName.set(local.name, { imported: getSpecifierName(imported), source: statement.source.value });
        }
      }
    }

    if (statement.type === 'ExportNamedDeclaration') {
      for (const { local, exported } of statement.specifiers) {
        const name = getSpecifierName(local);
        const origin =
          statement.source != null ? { imported: name, source: statement.source.value } : importByLocalName.get(name);

        if (origin != null) {
          reexports.push({ exported: getSpecifierName(exported), ...origin });
        }
      }
    }
  }

  return reexports;
}
