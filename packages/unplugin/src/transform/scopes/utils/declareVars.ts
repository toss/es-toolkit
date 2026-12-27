import { declarePattern } from './declarePattern.ts';
import type { AstNode } from '../../../types/AstNode.ts';
import type { Scope } from '../types/Scope.ts';
import type { ScopeAnalysis } from '../types/ScopeAnalysis.ts';

const NESTED_STATEMENT_KEYS = [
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

  for (const key of NESTED_STATEMENT_KEYS) {
    const children = Array.isArray(node[key]) ? node[key] : [node[key]];

    for (const child of children) {
      if (child != null) {
        declareVars(child, scope, analysis);
      }
    }
  }
}
