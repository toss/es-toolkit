import { getStringValue } from './getStringValue.ts';
import type { AstNode } from '../../../types/AstNode.ts';

export function getMemberName(member: AstNode): string | null {
  if (member.computed) {
    return getStringValue(member.property);
  }

  if (member.property.type === 'Identifier') {
    return member.property.name;
  }

  return null;
}
