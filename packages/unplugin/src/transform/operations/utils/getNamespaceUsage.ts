import { getMemberName } from './getMemberName.ts';
import { getPropertyName } from './getPropertyName.ts';
import { isWritten } from './isWritten.ts';
import type { AstNode } from '../../../types/AstNode.ts';
import type { Binding } from '../../scopes/types/Binding.ts';
import type { ScopeAnalysis } from '../../scopes/types/ScopeAnalysis.ts';
import type { ImportReplacement } from '../../types/ImportReplacement.ts';
import type { KeptImport } from '../../types/KeptImport.ts';
import type { ReplaceContext } from '../../types/ReplaceContext.ts';

interface FunctionUse {
  node: AstNode;
  name: string;
  replacement: ImportReplacement;
  isPlaceholder: boolean;
}

type NamespaceUsage =
  | { type: 'functions'; uses: FunctionUse[] }
  | { type: 'value' }
  | { type: 'unsupported'; keptImports: KeptImport[] };

const TYPE_ASSERTIONS = new Set(['TSAsExpression', 'TSNonNullExpression', 'TSSatisfiesExpression', 'TSTypeAssertion']);

export function getNamespaceUsage(
  binding: Binding,
  source: string,
  importedName: string,
  { options, scopes }: ReplaceContext
): NamespaceUsage {
  const uses: FunctionUse[] = [];
  const keptImports: KeptImport[] = [];
  let isValue = false;

  for (const reference of binding.references) {
    let { node, parents } = reference;

    while (TYPE_ASSERTIONS.has(parents[0].type)) {
      [node, ...parents] = parents;
    }

    const [parent, grandparent] = parents;

    if (parent.type === 'MemberExpression' && parent.object === node) {
      const name = getMemberName(parent);

      if (name == null) {
        isValue = true;
        continue;
      }

      const replacement = options.replace(source, name);

      if (replacement == null) {
        keptImports.push({ source, name, text: `${binding.name}.${name}` });
        continue;
      }

      if (isWritten(parent, grandparent)) {
        keptImports.push({ source, name: null, text: `${binding.name}.${name} = …` });
        continue;
      }

      uses.push({ node: parent, name, replacement, isPlaceholder: false });
      continue;
    }

    if (parent.callee === node || parent.tag === node) {
      keptImports.push({ source, name: null, text: `${binding.name}(…)` });
      continue;
    }

    if (isWritten(node, parent)) {
      keptImports.push({ source, name: null, text: `${binding.name} = …` });
      continue;
    }

    if (parent.type === 'VariableDeclarator' && parent.id.type === 'ObjectPattern') {
      isValue = true;

      for (const property of parent.id.properties) {
        const name = getPropertyName(property);

        if (name != null && options.replace(source, name) == null) {
          keptImports.push({ source, name, text: `${binding.name}.${name}` });
        }
      }
      continue;
    }

    const argument = getNamespaceArgument(node, parent, binding, scopes);

    if (argument == null || !options.isPlaceholder?.(source, importedName, argument)) {
      isValue = true;
      continue;
    }

    const replacement = options.replace(source, argument.functionName);

    if (replacement == null) {
      isValue = true;
      continue;
    }

    uses.push({ node, name: argument.functionName, replacement, isPlaceholder: true });
  }

  if (binding.declarations.length > 1 || keptImports.length > 0) {
    return { type: 'unsupported', keptImports };
  }

  if (isValue) {
    return { type: 'value' };
  }

  return { type: 'functions', uses };
}

function getNamespaceArgument(node: AstNode, parent: AstNode, binding: Binding, scopes: ScopeAnalysis) {
  if (parent.type !== 'CallExpression') {
    return null;
  }

  let callee = parent.callee;

  while (callee.type === 'CallExpression') {
    callee = callee.callee;
  }

  if (callee.type !== 'MemberExpression') {
    return null;
  }

  let object = callee.object;

  while (TYPE_ASSERTIONS.has(object.type)) {
    object = object.expression;
  }

  const functionName = getMemberName(callee);

  if (functionName == null || scopes.bindingByReference.get(object) !== binding) {
    return null;
  }

  return { functionName, argumentIndex: parent.arguments.indexOf(node), isCurried: parent.callee !== callee };
}
