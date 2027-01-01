import { compact as compactToolkit } from '../../array/compact.ts';
import { toArray } from '../_internal/toArray.ts';
import { isArrayLike } from '../predicate/isArrayLike.ts';

// eslint-disable-next-line es-x/no-bigint -- type-only, erased at build time
type Falsey = false | null | 0 | 0n | '' | undefined;

/**
 * Removes falsey values (false, null, 0, 0n, '', undefined, NaN) from an array.
 *
 * @template T - The type of elements in the array.
 * @param arr - The input array to remove falsey values.
 * @returns A new array with all falsey values removed.
 *
 * @example
 * compact([0, 0n, 1, false, 2, '', 3, null, undefined, 4, NaN, 5]);
 * Returns: [1, 2, 3, 4, 5]
 */
export function compact<T>(arr: ArrayLike<T | Falsey> | null | undefined): T[] {
  if (!isArrayLike(arr)) {
    return [];
  }

  return compactToolkit(toArray(arr));
}
