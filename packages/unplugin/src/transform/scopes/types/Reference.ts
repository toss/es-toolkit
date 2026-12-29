import type { AstNode } from '../../../types/AstNode.ts';

export interface Reference {
  node: AstNode;
  parents: AstNode[];
}
