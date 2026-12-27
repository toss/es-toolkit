import type { AstNode } from '../../types/AstNode.ts';
import type { ReplaceContext } from '../types/ReplaceContext.ts';

export function rewriteImportEquals(declaration: AstNode, { options, output, keptImports }: ReplaceContext) {
  const literal = declaration.moduleReference.expression;
  const source = literal.value;

  if (declaration.importKind === 'type' || !options.sourcePattern.test(source)) {
    return;
  }

  const path = options.replaceModule?.(source);

  if (path == null) {
    keptImports.push({ source, name: null, text: `import = require('${source}')` });
    return;
  }

  output.overwrite(literal.start + 1, literal.end - 1, path);
}
