import { declareName } from './declareName.ts';
import type { AstNode } from '../../../types/AstNode.ts';
import type { Scope } from '../types/Scope.ts';
import type { ScopeAnalysis } from '../types/ScopeAnalysis.ts';

export function declarePattern(pattern: AstNode | null, scope: Scope, analysis: ScopeAnalysis) {
  switch (pattern?.type) {
    case 'Identifier': {
      declareName(pattern, scope, analysis);
      break;
    }
    case 'ObjectPattern': {
      for (const property of pattern.properties) {
        declarePattern(property.type === 'RestElement' ? property : property.value, scope, analysis);
      }
      break;
    }
    case 'ArrayPattern': {
      for (const element of pattern.elements) {
        declarePattern(element, scope, analysis);
      }
      break;
    }
    case 'AssignmentPattern': {
      declarePattern(pattern.left, scope, analysis);
      break;
    }
    case 'RestElement': {
      declarePattern(pattern.argument, scope, analysis);
      break;
    }
    case 'TSParameterProperty': {
      declarePattern(pattern.parameter, scope, analysis);
      break;
    }
  }
}
