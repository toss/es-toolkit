import type { Reference } from '../../scopes/types/Reference.ts';

export const TYPE_ASSERTIONS = new Set([
  'TSAsExpression',
  'TSInstantiationExpression',
  'TSNonNullExpression',
  'TSSatisfiesExpression',
  'TSTypeAssertion',
]);

export function unwrapTypeAssertions(reference: Reference): Reference {
  let { node, parents } = reference;

  while (parents.length > 0 && TYPE_ASSERTIONS.has(parents[0].type)) {
    [node, ...parents] = parents;
  }

  return { node, parents };
}
