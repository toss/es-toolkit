import type { AstNode } from '../types/AstNode.ts';

export function getSpecifierName(name: AstNode): string {
  if (name.type === 'Literal') {
    return String(name.value);
  }

  return name.name;
}
