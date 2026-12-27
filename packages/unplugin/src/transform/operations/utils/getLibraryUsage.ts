import { getMemberName } from './getMemberName.ts';
import { getPropertyName } from './getPropertyName.ts';
import { isWritten } from './isWritten.ts';
import type { AstNode } from '../../../types/AstNode.ts';
import type { Binding } from '../../scopes/types/Binding.ts';
import type { ScopeAnalysis } from '../../scopes/types/ScopeAnalysis.ts';
import type { Library } from '../../types/Library.ts';
import type { TransformContext } from '../../types/TransformContext.ts';

interface FunctionUse {
  node: AstNode;
  name: string;
  isPlaceholder: boolean;
}

type LibraryUsage =
  | { type: 'functions'; uses: FunctionUse[] }
  | { type: 'value' }
  | { type: 'unsupported'; reasons: string[] };

interface LibraryUsageOptions {
  allowPlaceholders: boolean;
}

const TYPE_ASSERTIONS = new Set(['TSAsExpression', 'TSNonNullExpression', 'TSSatisfiesExpression', 'TSTypeAssertion']);
const FIRST_PLACEHOLDER_INDEX: Record<string, number> = { bind: 2, bindKey: 2, partial: 1, partialRight: 1 };
const CURRY_FUNCTIONS = new Set(['curry', 'curryRight']);

export function getLibraryUsage(
  binding: Binding,
  library: Library,
  context: TransformContext,
  { allowPlaceholders }: LibraryUsageOptions
): LibraryUsage {
  const { scopes, options } = context;
  const uses: FunctionUse[] = [];
  const reasons: string[] = [];
  let isUnsupported = binding.declarations.length > 1;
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

      if (!library.subpathByName.has(name)) {
        isUnsupported = true;

        if (!options.excludeFunctions.has(name)) {
          reasons.push(`${binding.name}.${name}`);
        }
        continue;
      }

      if (isWritten(parent, grandparent)) {
        isUnsupported = true;
        reasons.push(`${binding.name}.${name} = …`);
        continue;
      }

      uses.push({ node: parent, name, isPlaceholder: false });
      continue;
    }

    if (parent.callee === node || parent.tag === node) {
      isUnsupported = true;
      reasons.push(`${binding.name}(…)`);
      continue;
    }

    if (isWritten(node, parent)) {
      isUnsupported = true;
      reasons.push(`${binding.name} = …`);
      continue;
    }

    if (parent.type === 'VariableDeclarator' && parent.id.type === 'ObjectPattern') {
      isValue = true;

      for (const property of parent.id.properties) {
        const name = getPropertyName(property);

        if (name == null || library.subpathByName.has(name)) {
          continue;
        }

        isUnsupported = true;

        if (!options.excludeFunctions.has(name)) {
          reasons.push(`${binding.name}.${name}`);
        }
      }
      continue;
    }

    const placeholderName = allowPlaceholders ? getPlaceholderFunctionName(node, parent, binding, scopes) : null;

    if (placeholderName == null || !library.subpathByName.has(placeholderName)) {
      isValue = true;
      continue;
    }

    uses.push({ node, name: placeholderName, isPlaceholder: true });
  }

  if (isUnsupported) {
    return { type: 'unsupported', reasons };
  }

  if (isValue) {
    return { type: 'value' };
  }

  return { type: 'functions', uses };
}

function getPlaceholderFunctionName(node: AstNode, parent: AstNode, binding: Binding, scopes: ScopeAnalysis) {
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

  const name = getMemberName(callee);

  if (name == null || scopes.bindingByReference.get(object) !== binding) {
    return null;
  }

  // The arguments of `_.curry(fn)(_, 2)` can be placeholders, but not the ones of `_.curry(_)`.
  if (parent.callee !== callee) {
    return CURRY_FUNCTIONS.has(name) ? name : null;
  }

  return parent.arguments.indexOf(node) >= (FIRST_PLACEHOLDER_INDEX[name] ?? Infinity) ? name : null;
}
