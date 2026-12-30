import { getStringValue } from './getStringValue.ts';
import type { AstNode } from '../../../types/AstNode.ts';

export function getPropertyName(property: AstNode): string | null {
  if (property.type !== 'Property') {
    return null;
  }

  if (!property.computed && property.key.type === 'Identifier') {
    return property.key.name;
  }

  return getStringValue(property.key);
}
