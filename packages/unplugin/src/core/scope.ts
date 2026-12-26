import { type AstNode, isNode } from './ast.ts';

/**
 * A variable declared in the module, together with every place that reads or writes it.
 */
export interface Binding {
  name: string;
  /** Identifier nodes that declare the variable. `var` can declare the same variable more than once. */
  declarations: AstNode[];
  references: Reference[];
}

export interface Reference {
  node: AstNode;
  /** The enclosing nodes, nearest first. */
  parents: AstNode[];
}

export interface ScopeAnalysis {
  /** Finds the binding that an identifier node declares. */
  bindingOf(declaration: AstNode): Binding | undefined;
  /** `require(…)` calls where `require` is not a local variable, and `import(…)` expressions. */
  calls: Reference[];
  /** `import name = require(…)` declarations of TypeScript. */
  importEquals: AstNode[];
  /** Finds the variable that a reference points to. */
  resolve(reference: AstNode): Binding | undefined;
  /** Names that appear in the module. A generated name must not be one of them. */
  usedNames: Set<string>;
}

interface Scope {
  parent: Scope | null;
  bindings: Map<string, Binding>;
}

const FUNCTIONS = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);

/** TypeScript nodes that hold code that runs. Every other `TS*` node is erased and never holds a reference to a value. */
const TYPESCRIPT_VALUE_NODES = new Set([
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
]);

/** Keys that hold nested statements, which `var` declarations are hoisted out of. */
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

/**
 * Finds the variables of a module and the references to each of them.
 *
 * It tells an imported `_` from a parameter named `_` in an inner function, and ignores names used only as types.
 *
 * @param program - The program to analyze.
 * @returns Lookups for bindings, and the `require` and `import()` calls of the module.
 */
export function analyzeScopes(program: AstNode): ScopeAnalysis {
  const declared = new Map<AstNode, Binding>();
  const resolved = new Map<AstNode, Binding>();
  const usedNames = new Set<string>();
  const calls: Reference[] = [];
  const importEquals: AstNode[] = [];
  /** The nodes enclosing the node being visited, outermost first. */
  const ancestors: AstNode[] = [];

  function createScope(parent: Scope | null): Scope {
    return { parent, bindings: new Map() };
  }

  function declare(scope: Scope, identifier: AstNode): void {
    let binding = scope.bindings.get(identifier.name);

    if (binding == null) {
      binding = { name: identifier.name, declarations: [], references: [] };
      scope.bindings.set(identifier.name, binding);
    }

    binding.declarations.push(identifier);
    declared.set(identifier, binding);
    usedNames.add(identifier.name);
  }

  function declarePattern(scope: Scope, pattern: AstNode | null): void {
    if (pattern == null) {
      return;
    }

    switch (pattern.type) {
      case 'Identifier':
        declare(scope, pattern);
        break;
      case 'ObjectPattern':
        for (const property of pattern.properties) {
          declarePattern(scope, property.type === 'RestElement' ? property.argument : property.value);
        }
        break;
      case 'ArrayPattern':
        for (const element of pattern.elements) {
          declarePattern(scope, element);
        }
        break;
      case 'AssignmentPattern':
        declarePattern(scope, pattern.left);
        break;
      case 'RestElement':
        declarePattern(scope, pattern.argument);
        break;
      case 'TSParameterProperty':
        declarePattern(scope, pattern.parameter);
        break;
    }
  }

  /** Declares the names that are visible in the whole block: `let`, `const`, classes, functions, and imports. */
  function declareLexical(scope: Scope, statements: AstNode[]): void {
    for (const statement of statements) {
      const node =
        (statement.type === 'ExportNamedDeclaration' || statement.type === 'ExportDefaultDeclaration') &&
        statement.declaration != null
          ? statement.declaration
          : statement;

      switch (node.type) {
        case 'VariableDeclaration':
          if (node.kind !== 'var') {
            declareVariables(scope, node);
          }
          break;
        case 'ImportDeclaration':
          for (const specifier of node.specifiers) {
            declare(scope, specifier.local);
          }
          break;
        case 'FunctionDeclaration':
        case 'ClassDeclaration':
        case 'TSDeclareFunction':
        case 'TSEnumDeclaration':
        case 'TSImportEqualsDeclaration':
        case 'TSModuleDeclaration':
          if (node.id?.type === 'Identifier') {
            declare(scope, node.id);
          }
          break;
      }
    }
  }

  function declareVariables(scope: Scope, declaration: AstNode): void {
    for (const declarator of declaration.declarations) {
      declarePattern(scope, declarator.id);
    }
  }

  /** Declares the `var` variables of a function body, including the ones in nested blocks. */
  function declareHoisted(scope: Scope, node: AstNode): void {
    if (node.type === 'VariableDeclaration') {
      if (node.kind === 'var') {
        declareVariables(scope, node);
      }
      return;
    }

    if (
      FUNCTIONS.has(node.type) ||
      node.type.startsWith('Class') ||
      node.type.startsWith('TS') ||
      node.type.endsWith('Expression')
    ) {
      return;
    }

    for (const key of NESTED_STATEMENT_KEYS) {
      const child = node[key];

      if (Array.isArray(child)) {
        for (const item of child) {
          declareHoisted(scope, item);
        }
      } else if (isNode(child)) {
        declareHoisted(scope, child);
      }
    }
  }

  function lookup(scope: Scope, name: string): Binding | undefined {
    for (let current: Scope | null = scope; current != null; current = current.parent) {
      const binding = current.bindings.get(name);

      if (binding != null) {
        return binding;
      }
    }
  }

  function parentsOfCurrentNode(): AstNode[] {
    return ancestors.toReversed();
  }

  function visitReference(node: AstNode, scope: Scope): void {
    if (declared.has(node)) {
      return;
    }

    usedNames.add(node.name);

    const binding = lookup(scope, node.name);

    if (binding != null) {
      resolved.set(node, binding);
      binding.references.push({ node, parents: parentsOfCurrentNode() });
    }
  }

  function visitAll(nodes: Array<AstNode | null>, scope: Scope): void {
    for (const node of nodes) {
      visit(node, scope);
    }
  }

  function visitChildren(node: AstNode, scope: Scope): void {
    for (const key in node) {
      const child = node[key];

      if (Array.isArray(child)) {
        for (const item of child) {
          if (isNode(item)) {
            visit(item, scope);
          }
        }
      } else if (isNode(child)) {
        visit(child, scope);
      }
    }
  }

  function visit(node: AstNode | null | undefined, scope: Scope): void {
    if (node == null || (node.type.startsWith('TS') && !TYPESCRIPT_VALUE_NODES.has(node.type))) {
      return;
    }

    if (node.type === 'Identifier') {
      visitReference(node, scope);
      return;
    }

    if (
      (node.type === 'CallExpression' &&
        node.callee.type === 'Identifier' &&
        node.callee.name === 'require' &&
        lookup(scope, 'require') == null) ||
      node.type === 'ImportExpression'
    ) {
      calls.push({ node, parents: parentsOfCurrentNode() });
    }

    ancestors.push(node);
    visitNode(node, scope);
    ancestors.pop();
  }

  function visitNode(node: AstNode, scope: Scope): void {
    switch (node.type) {
      case 'FunctionDeclaration':
      case 'FunctionExpression':
      case 'ArrowFunctionExpression':
        visitFunction(node, scope);
        break;

      case 'ClassDeclaration':
      case 'ClassExpression': {
        const classScope = createScope(scope);

        if (node.type === 'ClassExpression' && node.id != null) {
          declare(classScope, node.id);
        }

        visitAll(node.decorators ?? [], scope);
        visit(node.superClass, classScope);
        visit(node.body, classScope);
        break;
      }

      case 'BlockStatement':
      case 'StaticBlock':
      case 'TSModuleBlock': {
        const blockScope = createScope(scope);

        if (node.type !== 'BlockStatement') {
          for (const statement of node.body) {
            declareHoisted(blockScope, statement);
          }
        }

        declareLexical(blockScope, node.body);
        visitAll(node.body, blockScope);
        break;
      }

      case 'ForStatement':
      case 'ForInStatement':
      case 'ForOfStatement': {
        const loopScope = createScope(scope);
        const head = node.type === 'ForStatement' ? node.init : node.left;

        if (head?.type === 'VariableDeclaration') {
          declareLexical(loopScope, [head]);
        }

        visitChildren(node, loopScope);
        break;
      }

      case 'SwitchStatement': {
        const switchScope = createScope(scope);

        visit(node.discriminant, scope);
        for (const switchCase of node.cases) {
          declareLexical(switchScope, switchCase.consequent);
        }
        visitAll(node.cases, switchScope);
        break;
      }

      case 'CatchClause': {
        const catchScope = createScope(scope);

        declarePattern(catchScope, node.param);
        visitChildren(node, catchScope);
        break;
      }

      case 'MemberExpression':
        visit(node.object, scope);
        if (node.computed) {
          visit(node.property, scope);
        }
        break;

      case 'Property':
      case 'MethodDefinition':
      case 'PropertyDefinition':
      case 'AccessorProperty':
        visitAll(node.decorators ?? [], scope);
        if (node.computed) {
          visit(node.key, scope);
        }
        visit(node.value, scope);
        break;

      case 'ExportNamedDeclaration':
        if (node.source == null) {
          visit(node.declaration, scope);
          visitAll(node.specifiers, scope);
        }
        break;

      case 'ExportSpecifier':
        visit(node.local, scope);
        break;

      case 'LabeledStatement':
        visit(node.body, scope);
        break;

      case 'JSXOpeningElement':
      case 'JSXClosingElement':
        visitJsxName(node.name, scope);
        visitAll(node.attributes ?? [], scope);
        break;

      case 'JSXAttribute':
        visit(node.value, scope);
        break;

      case 'TSEnumMember':
        visit(node.initializer, scope);
        break;

      case 'TSModuleDeclaration':
        visit(node.body, scope);
        break;

      case 'TSImportEqualsDeclaration':
        if (node.moduleReference.type === 'TSExternalModuleReference') {
          importEquals.push(node);
        } else {
          let name = node.moduleReference;

          while (name.type === 'TSQualifiedName') {
            name = name.left;
          }
          visit(name, scope);
        }
        break;

      case 'ImportDeclaration':
      case 'ExportAllDeclaration':
      case 'BreakStatement':
      case 'ContinueStatement':
      case 'MetaProperty':
        break;

      default:
        visitChildren(node, scope);
    }
  }

  function visitFunction(node: AstNode, scope: Scope): void {
    let outerScope = scope;

    if (node.type === 'FunctionExpression' && node.id != null) {
      outerScope = createScope(scope);
      declare(outerScope, node.id);
    }

    // Parameters and the body have separate scopes: in `function f(a = _) { var _; }`, the first `_` is the outer one.
    const parameterScope = createScope(outerScope);

    for (const parameter of node.params) {
      declarePattern(parameterScope, parameter);
    }
    visitAll(node.params, parameterScope);

    if (node.body?.type !== 'BlockStatement') {
      visit(node.body, parameterScope);
      return;
    }

    const bodyScope = createScope(parameterScope);

    declareHoisted(bodyScope, node.body);
    declareLexical(bodyScope, node.body.body);
    ancestors.push(node.body);
    visitAll(node.body.body, bodyScope);
    ancestors.pop();
  }

  function visitJsxName(name: AstNode, scope: Scope): void {
    let root = name;

    while (root.type === 'JSXMemberExpression') {
      root = root.object;
    }

    if (root.type === 'JSXIdentifier') {
      visitReference(root, scope);
    }
  }

  const programScope = createScope(null);

  for (const statement of program.body) {
    declareHoisted(programScope, statement);
  }
  declareLexical(programScope, program.body);
  ancestors.push(program);
  visitAll(program.body, programScope);

  return {
    bindingOf: declaration => declared.get(declaration),
    calls,
    importEquals,
    resolve: reference => resolved.get(reference),
    usedNames,
  };
}
