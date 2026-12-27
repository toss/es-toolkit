import type MagicString from 'magic-string';
import type { TransformOptions } from './TransformOptions.ts';
import type { AstNode } from '../../types/AstNode.ts';
import type { ScopeAnalysis } from '../scopes/types/ScopeAnalysis.ts';

export interface TransformContext {
  code: string;
  program: AstNode;
  options: TransformOptions;
  isTypeScript: boolean;
  scopes: ScopeAnalysis;
  output: MagicString;
  localNameBySubpath: Map<string, string>;
  keptLodash: Set<string>;
  usesCompatObject: boolean;
}
