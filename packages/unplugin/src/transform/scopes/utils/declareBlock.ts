import { declareName } from './declareName.ts';
import { declarePattern } from './declarePattern.ts';
import type { AstNode } from '../../../types/AstNode.ts';
import type { Scope } from '../types/Scope.ts';
import type { ScopeAnalysis } from '../types/ScopeAnalysis.ts';

export function declareBlock(statements: AstNode[], scope: Scope, analysis: ScopeAnalysis) {
  for (const statement of statements) {
    const isExport = statement.type === 'ExportNamedDeclaration' || statement.type === 'ExportDefaultDeclaration';
    const declaration = isExport ? statement.declaration : statement;

    switch (declaration?.type) {
      case 'VariableDeclaration': {
        if (declaration.kind === 'var') {
          break;
        }

        for (const { id } of declaration.declarations) {
          declarePattern(id, scope, analysis);
        }
        break;
      }
      case 'ImportDeclaration': {
        for (const { local } of declaration.specifiers) {
          declareName(local, scope, analysis);
        }
        break;
      }
      case 'FunctionDeclaration':
      case 'ClassDeclaration':
      case 'TSDeclareFunction':
      case 'TSEnumDeclaration':
      case 'TSImportEqualsDeclaration':
      case 'TSModuleDeclaration': {
        if (declaration.id?.type === 'Identifier') {
          declareName(declaration.id, scope, analysis);
        }
        break;
      }
    }
  }
}
