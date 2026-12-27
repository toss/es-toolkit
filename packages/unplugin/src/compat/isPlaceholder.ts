import type { NamespaceArgument } from '../transform/types/NamespaceArgument.ts';

/**
 * Checks if `_`, passed to one of its own functions, is a placeholder.
 *
 * @param {NamespaceArgument} argument - The function that takes `_`, and the position of `_` in the arguments.
 * `isCurried` is `true` for the calls after the first one, as in `_.curry(fn)(_, 2)`.
 * @returns {boolean} `true` if the function reads `_` as a placeholder.
 *
 * @example
 * // _.partial(fn, _, 2)
 * isPlaceholder({ functionName: 'partial', argumentIndex: 1, isCurried: false });
 * // Returns: true
 *
 * // _.curry(_)
 * isPlaceholder({ functionName: 'curry', argumentIndex: 0, isCurried: false });
 * // Returns: false
 */
export function isPlaceholder({ functionName, argumentIndex, isCurried }: NamespaceArgument) {
  if (isCurried) {
    return functionName === 'curry' || functionName === 'curryRight';
  }

  const firstPlaceholderIndex: Record<string, number> = { bind: 2, bindKey: 2, partial: 1, partialRight: 1 };

  return argumentIndex >= (firstPlaceholderIndex[functionName] ?? Infinity);
}
