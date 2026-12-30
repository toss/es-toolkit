import type { AstNode } from '../../../types/AstNode.ts';
import type { ReplaceContext } from '../../types/ReplaceContext.ts';
import { hasSource } from '../../utils/hasSource.ts';

export function hasDynamicSource(node: AstNode, { code, program, options, scopes }: ReplaceContext) {
  const identifier = scopes.bindingByReference.get(node)?.declarations[0];

  if (identifier == null) {
    return hasSource(code.slice(node.start, node.end), options.sourcePattern);
  }

  for (const statement of program.body) {
    const declaration = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement;

    if (declaration?.type !== 'VariableDeclaration') {
      continue;
    }

    for (const { id, init } of declaration.declarations) {
      if (id === identifier && init != null) {
        return hasSource(code.slice(init.start, init.end), options.sourcePattern);
      }
    }
  }

  return false;
}
