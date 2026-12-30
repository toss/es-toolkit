import type { AstNode } from '../../../types/AstNode.ts';
import type { Binding } from '../types/Binding.ts';
import type { Scope } from '../types/Scope.ts';
import type { ScopeAnalysis } from '../types/ScopeAnalysis.ts';

export function declareName(identifier: AstNode, scope: Scope, analysis: ScopeAnalysis) {
  const { name } = identifier;
  const binding: Binding = scope.bindingByName.get(name) ?? { name, declarations: [], references: [] };

  binding.declarations.push(identifier);
  scope.bindingByName.set(name, binding);
  analysis.bindingByDeclaration.set(identifier, binding);
  analysis.usedNames.add(name);
}
