import { declarePattern } from './declarePattern.ts';
import type { AstNode } from '../../../types/AstNode.ts';
import type { Scope } from '../types/Scope.ts';
import type { ScopeAnalysis } from '../types/ScopeAnalysis.ts';

export function declareVars(node: AstNode, scope: Scope, analysis: ScopeAnalysis) {
  if (node.type === 'VariableDeclaration') {
    if (node.kind !== 'var') {
      return;
    }

    for (const { id } of node.declarations) {
      declarePattern(id, scope, analysis);
    }
    return;
  }

  if (/^(?:FunctionDeclaration|Class.*|TS.*|.*Expression)$/.test(node.type)) {
    return;
  }

  const nestedStatementKeys = [
    'body',
    'consequent',
    'alternate',
    'block',
    'handler',
    'finalizer',
    'cases',
    'init',
    'left',
    'declaration',
  ];

  for (const key of nestedStatementKeys) {
    const children = Array.isArray(node[key]) ? node[key] : [node[key]];

    for (const child of children) {
      if (child != null) {
        declareVars(child, scope, analysis);
      }
    }
  }
}
