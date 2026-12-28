import type MagicString from 'magic-string';
import type { ImportReplacement } from './ImportReplacement.ts';
import type { KeptImport } from './KeptImport.ts';
import type { ReplaceImportsOptions } from './ReplaceImportsOptions.ts';
import type { AstNode } from '../../types/AstNode.ts';
import type { ScopeAnalysis } from '../scopes/types/ScopeAnalysis.ts';

export interface ReplaceContext {
  code: string;
  program: AstNode;
  isTypeScript: boolean;
  options: ReplaceImportsOptions;
  scopes: ScopeAnalysis;
  output: MagicString;
  localNameByReplacement: Map<string, string>;
  keptImports: KeptImport[];
  replacedNamespaces: ImportReplacement[];
}
