import type { AstNode } from '../../../types/AstNode.ts';
import type { TransformContext } from '../../types/TransformContext.ts';

export function isTypeSpecifier(specifier: AstNode, { isTypeScript, scopes }: TransformContext) {
  if (specifier.importKind === 'type' || specifier.exportKind === 'type') {
    return true;
  }

  if (!isTypeScript || specifier.type !== 'ImportSpecifier') {
    return false;
  }

  // TypeScript erases an import without references to its value.
  return scopes.bindingByDeclaration.get(specifier.local)?.references.length === 0;
}
