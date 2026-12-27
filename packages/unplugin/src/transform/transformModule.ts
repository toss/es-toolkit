import MagicString from 'magic-string';
import { rewriteDynamicImport } from './operations/rewriteDynamicImport.ts';
import { rewriteExport } from './operations/rewriteExport.ts';
import { rewriteImport } from './operations/rewriteImport.ts';
import { rewriteImportEquals } from './operations/rewriteImportEquals.ts';
import { rewriteRequire } from './operations/rewriteRequire.ts';
import { analyzeScopes } from './scopes/analyzeScopes.ts';
import type { TransformContext } from './types/TransformContext.ts';
import type { TransformOptions } from './types/TransformOptions.ts';
import type { TransformResult } from './types/TransformResult.ts';
import { IMPORT_HINT } from '../constants/patterns.ts';
import { getSpecifierName } from '../utils/getSpecifierName.ts';
import { parseModule } from '../utils/parseModule.ts';
import { toFilePath } from '../utils/toFilePath.ts';

export function transformModule(code: string, id: string, options: TransformOptions): TransformResult {
  if (!IMPORT_HINT.test(code)) {
    return { output: null, keptLodash: [], usesCompatObject: false };
  }

  const isScript = /\.[cm]?[jt]sx?$/.test(toFilePath(id));
  // `<script>…</script>` of a component that is not compiled yet is valid JSX.
  const isUncompiled = !isScript && /^\s*</.test(code);
  const parsed = isUncompiled ? null : parseModule(code, id);

  if (parsed == null) {
    const reason = isScript
      ? '(the file could not be parsed)'
      : '(the file is not compiled yet: put this plugin after the one that compiles it)';
    const usesLodash = options.lodash && /['"`]lodash(?:-es)?(?:[./][^'"`]*)?['"`]/.test(code);

    return { output: null, keptLodash: usesLodash ? [reason] : [], usesCompatObject: false };
  }

  const { program, isTypeScript } = parsed;
  const scopes = analyzeScopes(program);
  const context: TransformContext = {
    code,
    program,
    options,
    isTypeScript,
    scopes,
    output: new MagicString(code),
    localNameBySubpath: new Map(),
    keptLodash: new Set(),
    usesCompatObject: false,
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
        const source = statement.source.value;

        if (options.lodash && statement.exportKind !== 'type' && /^lodash(?:-es)?(?:[./]|$)/.test(source)) {
          const alias = statement.exported != null ? ` as ${getSpecifierName(statement.exported)}` : '';
          context.keptLodash.add(`export *${alias} from '${source}'`);
        }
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

  const { output, keptLodash, usesCompatObject } = context;

  if (!output.hasChanged()) {
    return { output: null, keptLodash: [...keptLodash], usesCompatObject };
  }

  return {
    output: {
      code: output.toString(),
      map: output.generateMap({ hires: 'boundary', source: id, includeContent: true }),
    },
    keptLodash: [...keptLodash],
    usesCompatObject,
  };
}
