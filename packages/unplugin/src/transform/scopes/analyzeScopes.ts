import type { Scope } from './types/Scope.ts';
import type { ScopeAnalysis } from './types/ScopeAnalysis.ts';
import { createScope } from './utils/createScope.ts';
import { declareBlock } from './utils/declareBlock.ts';
import { declarePattern } from './utils/declarePattern.ts';
import { declareVars } from './utils/declareVars.ts';
import type { AstNode } from '../../types/AstNode.ts';

export function analyzeScopes(program: AstNode) {
  const analysis: ScopeAnalysis = {
    bindingByDeclaration: new Map(),
    bindingByReference: new Map(),
    requireCalls: [],
    dynamicImports: [],
    importEquals: [],
    usedNames: new Set(),
  };
  const scope = createScope(null);

  for (const statement of program.body) {
    declareVars(statement, scope, analysis);
  }

  declareBlock(program.body, scope, analysis);
  visitAll(program.body, scope, [program], analysis);

  return analysis;
}

function visitAll(nodes: AstNode[], scope: Scope, ancestors: AstNode[], analysis: ScopeAnalysis) {
  for (const node of nodes) {
    if (Array.isArray(node)) {
      visitAll(node, scope, ancestors, analysis);
      continue;
    }

    if (node?.type != null) {
      visit(node, scope, ancestors, analysis);
    }
  }
}

function visit(node: AstNode, scope: Scope, ancestors: AstNode[], analysis: ScopeAnalysis) {
  if (node.type.startsWith('TS')) {
    // Every other `TS*` node is erased when it is compiled, so it holds no references to values.
    const valueNodes = [
      'TSAsExpression',
      'TSSatisfiesExpression',
      'TSNonNullExpression',
      'TSTypeAssertion',
      'TSInstantiationExpression',
      'TSExportAssignment',
      'TSParameterProperty',
      'TSEnumDeclaration',
      'TSEnumBody',
      'TSEnumMember',
      'TSModuleDeclaration',
      'TSModuleBlock',
      'TSImportEqualsDeclaration',
    ];

    if (!valueNodes.includes(node.type)) {
      return;
    }
  }

  if (node.type === 'Identifier') {
    addReference(node, scope, ancestors, analysis);
    return;
  }

  if (node.type === 'ImportExpression') {
    analysis.dynamicImports.push(node);
  }

  if (node.type === 'CallExpression' && node.callee.name === 'require' && getBinding('require', scope) == null) {
    analysis.requireCalls.push({ node, parents: ancestors.toReversed() });
  }

  ancestors.push(node);

  switch (node.type) {
    case 'FunctionDeclaration':
    case 'FunctionExpression':
    case 'ArrowFunctionExpression': {
      // The body has its own scope: in `function f(a = _) { var _; }`, the first `_` is the outer one.
      const parameterScope = createScope(scope);
      const bodyScope = createScope(parameterScope);

      if (node.type === 'FunctionExpression') {
        declarePattern(node.id, parameterScope, analysis);
      }

      for (const parameter of node.params) {
        declarePattern(parameter, parameterScope, analysis);
      }

      visitAll(node.params, parameterScope, ancestors, analysis);

      if (node.body?.type !== 'BlockStatement') {
        visitAll([node.body], parameterScope, ancestors, analysis);
        break;
      }

      declareVars(node.body, bodyScope, analysis);
      declareBlock(node.body.body, bodyScope, analysis);

      ancestors.push(node.body);
      visitAll(node.body.body, bodyScope, ancestors, analysis);
      ancestors.pop();
      break;
    }

    case 'ClassDeclaration':
    case 'ClassExpression': {
      const classScope = createScope(scope);

      if (node.type === 'ClassExpression') {
        declarePattern(node.id, classScope, analysis);
      }

      visitAll(node.decorators ?? [], scope, ancestors, analysis);
      visitAll([node.superClass, node.body], classScope, ancestors, analysis);
      break;
    }

    case 'BlockStatement': {
      const blockScope = createScope(scope);

      declareBlock(node.body, blockScope, analysis);
      visitAll(node.body, blockScope, ancestors, analysis);
      break;
    }

    case 'StaticBlock':
    case 'TSModuleBlock': {
      const blockScope = createScope(scope);

      for (const statement of node.body) {
        declareVars(statement, blockScope, analysis);
      }

      declareBlock(node.body, blockScope, analysis);
      visitAll(node.body, blockScope, ancestors, analysis);
      break;
    }

    case 'ForStatement':
    case 'ForInStatement':
    case 'ForOfStatement': {
      const loopScope = createScope(scope);
      const head = node.type === 'ForStatement' ? node.init : node.left;

      if (head != null) {
        declareBlock([head], loopScope, analysis);
      }

      visitAll(Object.values(node), loopScope, ancestors, analysis);
      break;
    }

    case 'SwitchStatement': {
      const switchScope = createScope(scope);

      for (const { consequent } of node.cases) {
        declareBlock(consequent, switchScope, analysis);
      }

      visitAll([node.discriminant], scope, ancestors, analysis);
      visitAll(node.cases, switchScope, ancestors, analysis);
      break;
    }

    case 'CatchClause': {
      const catchScope = createScope(scope);

      declarePattern(node.param, catchScope, analysis);
      visitAll([node.param, node.body], catchScope, ancestors, analysis);
      break;
    }

    case 'MemberExpression': {
      visitAll([node.object, node.computed ? node.property : null], scope, ancestors, analysis);
      break;
    }

    case 'Property':
    case 'MethodDefinition':
    case 'PropertyDefinition':
    case 'AccessorProperty': {
      visitAll(node.decorators ?? [], scope, ancestors, analysis);
      visitAll([node.computed ? node.key : null, node.value], scope, ancestors, analysis);
      break;
    }

    case 'ExportNamedDeclaration': {
      if (node.source == null) {
        visitAll([node.declaration, ...node.specifiers], scope, ancestors, analysis);
      }
      break;
    }

    case 'ExportSpecifier': {
      visitAll([node.local], scope, ancestors, analysis);
      break;
    }

    case 'LabeledStatement':
    case 'TSModuleDeclaration': {
      visitAll([node.body], scope, ancestors, analysis);
      break;
    }

    case 'JSXOpeningElement':
    case 'JSXClosingElement': {
      let { name } = node;

      while (name.type === 'JSXMemberExpression') {
        name = name.object;
      }

      if (name.type === 'JSXIdentifier') {
        addReference(name, scope, ancestors, analysis);
      }

      visitAll(node.attributes ?? [], scope, ancestors, analysis);
      break;
    }

    case 'JSXAttribute': {
      visitAll([node.value], scope, ancestors, analysis);
      break;
    }

    case 'TSEnumMember': {
      visitAll([node.initializer], scope, ancestors, analysis);
      break;
    }

    case 'TSImportEqualsDeclaration': {
      let name = node.moduleReference;

      if (name.type === 'TSExternalModuleReference') {
        analysis.importEquals.push(node);
        break;
      }

      while (name.type === 'TSQualifiedName') {
        name = name.left;
      }

      visitAll([name], scope, ancestors, analysis);
      break;
    }

    case 'ImportDeclaration':
    case 'ExportAllDeclaration':
    case 'BreakStatement':
    case 'ContinueStatement':
    case 'MetaProperty': {
      break;
    }

    default: {
      visitAll(Object.values(node), scope, ancestors, analysis);
    }
  }

  ancestors.pop();
}

function addReference(node: AstNode, scope: Scope, ancestors: AstNode[], analysis: ScopeAnalysis) {
  if (analysis.bindingByDeclaration.has(node)) {
    return;
  }

  analysis.usedNames.add(node.name);

  const binding = getBinding(node.name, scope);

  if (binding == null) {
    return;
  }

  analysis.bindingByReference.set(node, binding);
  binding.references.push({ node, parents: ancestors.toReversed() });
}

function getBinding(name: string, scope: Scope) {
  for (let current: Scope | null = scope; current != null; current = current.parent) {
    const binding = current.bindingByName.get(name);

    if (binding != null) {
      return binding;
    }
  }

  return null;
}
