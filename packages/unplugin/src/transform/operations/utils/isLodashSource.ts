import type { AstNode } from '../../../types/AstNode.ts';
import type { TransformContext } from '../../types/TransformContext.ts';

const LODASH_TEXT = /['"`]lodash(?:-es)?(?:[./'"`]|$)/;

export function isLodashSource(node: AstNode, { code, program, scopes }: TransformContext) {
  const identifier = scopes.bindingByReference.get(node)?.declarations[0];

  if (identifier == null) {
    return LODASH_TEXT.test(code.slice(node.start, node.end));
  }

  for (const statement of program.body) {
    const declaration = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement;

    if (declaration?.type !== 'VariableDeclaration') {
      continue;
    }

    for (const { id, init } of declaration.declarations) {
      if (id === identifier && init != null) {
        return LODASH_TEXT.test(code.slice(init.start, init.end));
      }
    }
  }

  return false;
}
