import { type AstNode, staticMemberName, staticString } from './ast.ts';
import type { Binding, Reference, ScopeAnalysis } from './scope.ts';

/**
 * How a variable that holds a whole library, such as `_`, is used in a module.
 *
 * - `static`: only through functions known at build time, as in `_.isEqual(a, b)`, or as a placeholder argument.
 * - `keep`: in a way that only works with the original library, as in `_.chain(a)` or `_(a)`.
 * - `value`: as a value on its own, as in `fn(_)` or `_[name]`.
 */
export type Usage =
  | { type: 'static'; members: MemberUse[]; placeholders: MemberUse[] }
  | { type: 'keep'; reasons: string[] }
  | { type: 'value' };

/** A piece of code to replace, and the function it refers to. */
export interface MemberUse {
  node: AstNode;
  name: string;
}

/** The index of the first argument that can be a placeholder. */
const PLACEHOLDER_START: Record<string, number> = { bind: 2, bindKey: 2, partial: 1, partialRight: 1 };
/** Functions that return a function whose arguments can be placeholders, as in `_.curry(fn)(_, 2)`. */
const CURRY_FUNCTIONS = new Set(['curry', 'curryRight']);

const TYPE_ASSERTIONS = new Set(['TSAsExpression', 'TSNonNullExpression', 'TSSatisfiesExpression', 'TSTypeAssertion']);

interface UsageOptions {
  scopes: ScopeAnalysis;
  /** Whether the library has the function, and it can be moved to its subpath. */
  isMovable: (name: string) => boolean;
  /** Whether the user asked to leave the function alone. It keeps the library, but it is not worth a warning. */
  isExcluded: (name: string) => boolean;
  /** Whether passing the variable itself means a placeholder argument. */
  allowPlaceholders: boolean;
}

/**
 * Decides how a variable that holds a whole library is used.
 *
 * @param binding - The variable to look at.
 * @param options - What is known about the library.
 * @returns The usage. If any use needs the original library, the result is `keep`.
 */
export function analyzeUsage(binding: Binding, options: UsageOptions): Usage {
  const { scopes, isMovable, isExcluded, allowPlaceholders } = options;
  const members: MemberUse[] = [];
  const placeholders: MemberUse[] = [];
  const reasons = new Set<string>();
  let isKept = binding.declarations.length > 1;
  let isValue = false;

  function keep(reason: string | null): void {
    isKept = true;
    if (reason != null) {
      reasons.add(reason);
    }
  }

  function keepMember(name: string): void {
    keep(isExcluded(name) ? null : `${binding.name}.${name}`);
  }

  for (const reference of binding.references) {
    const { node, parents } = skipTypeAssertions(reference);
    const [parent, grandparent] = parents;

    if (parent.type === 'MemberExpression' && parent.object === node) {
      const name = staticMemberName(parent);

      if (name == null) {
        isValue = true;
      } else if (!isMovable(name)) {
        keepMember(name);
      } else if (isWritten(parent, grandparent)) {
        keep(`${binding.name}.${name} = …`);
      } else {
        members.push({ node: parent, name });
      }
      continue;
    }

    if (
      ((parent.type === 'CallExpression' || parent.type === 'NewExpression') && parent.callee === node) ||
      (parent.type === 'TaggedTemplateExpression' && parent.tag === node)
    ) {
      keep(`${binding.name}(…)`);
      continue;
    }

    if (isWritten(node, parent)) {
      keep(`${binding.name} = …`);
      continue;
    }

    if (parent.type === 'VariableDeclarator' && parent.init === node && parent.id.type === 'ObjectPattern') {
      // `const { chain } = _` reads members too. They would be `undefined` if the library did not have them.
      for (const property of parent.id.properties) {
        const name = property.type === 'Property' ? staticPropertyName(property) : null;

        if (name != null && !isMovable(name)) {
          keepMember(name);
        }
      }
      isValue = true;
      continue;
    }

    const placeholderOf = allowPlaceholders ? findPlaceholderFunction(node, parent, binding, scopes) : null;

    if (placeholderOf != null && isMovable(placeholderOf)) {
      placeholders.push({ node, name: placeholderOf });
    } else {
      isValue = true;
    }
  }

  if (isKept) {
    return { type: 'keep', reasons: [...reasons] };
  }

  return isValue ? { type: 'value' } : { type: 'static', members, placeholders };
}

/**
 * Reads `_ as any` as `_`, because type assertions are erased.
 */
function skipTypeAssertions({ node, parents }: Reference): Reference {
  let depth = 0;

  while (TYPE_ASSERTIONS.has(parents[depth].type)) {
    depth++;
  }

  return depth === 0 ? { node, parents } : { node: parents[depth - 1], parents: parents.slice(depth) };
}

/**
 * Reads the key of a property such as `{ isEqual }` or `{ 'isEqual': eq }`.
 */
export function staticPropertyName(property: AstNode): string | null {
  return !property.computed && property.key.type === 'Identifier' ? property.key.name : staticString(property.key);
}

/**
 * Checks whether a node is assigned to, updated, or deleted.
 */
export function isWritten(node: AstNode, parent: AstNode | undefined): boolean {
  switch (parent?.type) {
    case 'AssignmentExpression':
    case 'AssignmentPattern':
    case 'ForInStatement':
    case 'ForOfStatement':
      return parent.left === node;
    case 'UpdateExpression':
    case 'RestElement':
    case 'ArrayPattern':
      return true;
    case 'UnaryExpression':
      return parent.operator === 'delete';
    default:
      return false;
  }
}

/**
 * Finds the function that receives a node as a placeholder argument: `partial` for the `_` of `_.partial(fn, _, 2)`.
 */
function findPlaceholderFunction(
  node: AstNode,
  parent: AstNode,
  binding: Binding,
  scopes: ScopeAnalysis
): string | null {
  if (parent.type !== 'CallExpression') {
    return null;
  }

  let callee = parent.callee;
  let depth = 0;

  while (callee.type === 'CallExpression') {
    callee = callee.callee;
    depth++;
  }

  if (callee.type !== 'MemberExpression') {
    return null;
  }

  let { object } = callee;

  while (TYPE_ASSERTIONS.has(object.type)) {
    object = object.expression;
  }

  if (scopes.resolve(object) !== binding) {
    return null;
  }

  const name = staticMemberName(callee);

  if (name == null) {
    return null;
  }

  const isPlaceholder =
    depth === 0 ? parent.arguments.indexOf(node) >= (PLACEHOLDER_START[name] ?? Infinity) : CURRY_FUNCTIONS.has(name);

  return isPlaceholder ? name : null;
}
