import MagicString from 'magic-string';
import { rewriteDynamicImport } from './operations/rewriteDynamicImport.ts';
import { rewriteExport } from './operations/rewriteExport.ts';
import { rewriteImport } from './operations/rewriteImport.ts';
import { rewriteImportEquals } from './operations/rewriteImportEquals.ts';
import { rewriteRequire } from './operations/rewriteRequire.ts';
import { analyzeScopes } from './scopes/analyzeScopes.ts';
import type { ReplaceContext } from './types/ReplaceContext.ts';
import type { ReplaceImportsOptions } from './types/ReplaceImportsOptions.ts';
import { hasSource } from './utils/hasSource.ts';
import type { AstNode } from '../types/AstNode.ts';
import type { Module } from '../types/Module.ts';
import { getSpecifierName } from '../utils/getSpecifierName.ts';
import { parseModule } from '../utils/parseModule.ts';
import { toFilePath } from '../utils/toFilePath.ts';

export function replaceImports(module: Module, options: ReplaceImportsOptions) {
  const { id, code } = module;

  if (!hasSource(code, options.sourcePattern)) {
    return { output: null, keptImports: [], replacedNamespaces: [] };
  }

  const isScript = /\.[cm]?[jt]sx?$/.test(toFilePath(id));

  // `<script>…</script>` of a component that is not compiled yet is valid JSX.
  if (!isScript && /^\s*</.test(code)) {
    const text = '(the file is not compiled yet: put this plugin after the one that compiles it)';

    return { output: null, keptImports: [{ source: null, name: null, text }], replacedNamespaces: [] };
  }

  const parsed = parseModule(module);

  if (parsed == null) {
    const text = '(the file could not be parsed)';

    return { output: null, keptImports: [{ source: null, name: null, text }], replacedNamespaces: [] };
  }

  const { program, isTypeScript } = parsed;
  const scopes = analyzeScopes(program);
  const context: ReplaceContext = {
    code,
    program,
    isTypeScript,
    options,
    scopes,
    output: new MagicString(code),
    localNameByReplacement: new Map(),
    keptImports: [],
    replacedNamespaces: [],
  };

  for (const statement of program.body) {
    switch (statement.type) {
      case 'ImportDeclaration': {
        rewriteImport(statement, context);
        break;
      }
      case 'ExportNamedDeclaration': {
        rewriteExport(statement, context);
        break;
      }
      case 'ExportAllDeclaration': {
        keepExportAll(statement, context);
        break;
      }
    }
  }

  for (const call of scopes.requireCalls) {
    rewriteRequire(call, context);
  }

  for (const expression of scopes.dynamicImports) {
    rewriteDynamicImport(expression, context);
  }

  for (const declaration of scopes.importEquals) {
    rewriteImportEquals(declaration, context);
  }

  const { output, keptImports, replacedNamespaces } = context;

  if (!output.hasChanged()) {
    return { output: null, keptImports, replacedNamespaces };
  }

  return {
    output: {
      code: output.toString(),
      map: output.generateMap({ hires: 'boundary', source: id, includeContent: true }),
    },
    keptImports,
    replacedNamespaces,
  };
}

function keepExportAll({ source, exported, exportKind }: AstNode, { options, keptImports }: ReplaceContext) {
  if (exportKind === 'type' || !options.sourcePattern.test(source.value)) {
    return;
  }

  const alias = exported != null ? ` as ${getSpecifierName(exported)}` : '';

  keptImports.push({ source: source.value, name: null, text: `export *${alias} from '${source.value}'` });
}
