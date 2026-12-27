import type { Binding } from './Binding.ts';
import type { Reference } from './Reference.ts';
import type { AstNode } from '../../../types/AstNode.ts';

export interface ScopeAnalysis {
  bindingByDeclaration: Map<AstNode, Binding>;
  bindingByReference: Map<AstNode, Binding>;
  requireCalls: Reference[];
  dynamicImports: AstNode[];
  importEquals: AstNode[];
  usedNames: Set<string>;
}
