import type { Reference } from './Reference.ts';
import type { AstNode } from '../../../types/AstNode.ts';

export interface Binding {
  name: string;
  declarations: AstNode[];
  references: Reference[];
}
