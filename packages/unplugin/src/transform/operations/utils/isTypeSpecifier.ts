import type { AstNode } from '../../../types/AstNode.ts';
import type { ReplaceContext } from '../../types/ReplaceContext.ts';

export function isTypeSpecifier(specifier: AstNode, { isTypeScript, scopes }: ReplaceContext) {
  if (specifier.importKind === 'type' || specifier.exportKind === 'type') {
    return true;
  }

  if (!isTypeScript || specifier.type !== 'ImportSpecifier') {
    return false;
  }

  // TypeScript erases an import without references to its value.
  return scopes.bindingByDeclaration.get(specifier.local)?.references.length === 0;
}
