import { getReplacement } from './utils/getReplacement.ts';
import type { AstNode } from '../../types/AstNode.ts';
import type { TransformContext } from '../types/TransformContext.ts';

export function rewriteImportEquals(declaration: AstNode, { options, output, keptLodash }: TransformContext) {
  if (declaration.importKind === 'type') {
    return;
  }

  const literal = declaration.moduleReference.expression;
  const replacement = getReplacement(literal.value, options);

  switch (replacement?.type) {
    case 'library': {
      if (replacement.library.isLodash) {
        keptLodash.add(`import = require('${literal.value}')`);
      }
      break;
    }
    case 'function': {
      output.overwrite(literal.start + 1, literal.end - 1, replacement.path);
      break;
    }
    case 'unsupported': {
      keptLodash.add(`import = require('${literal.value}')`);
      break;
    }
  }
}
