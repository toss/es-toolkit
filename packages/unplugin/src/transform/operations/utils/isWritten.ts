import type { AstNode } from '../../../types/AstNode.ts';

export function isWritten(node: AstNode, parent: AstNode | undefined): boolean {
  switch (parent?.type) {
    case 'AssignmentExpression':
    case 'AssignmentPattern':
    case 'ForInStatement':
    case 'ForOfStatement': {
      return parent.left === node;
    }
    case 'UpdateExpression':
    case 'RestElement':
    case 'ArrayPattern': {
      return true;
    }
    case 'UnaryExpression': {
      return parent.operator === 'delete';
    }
    default: {
      return false;
    }
  }
}
