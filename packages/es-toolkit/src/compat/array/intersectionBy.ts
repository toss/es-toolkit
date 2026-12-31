import { intersectionBy as intersectionByToolkit } from '../../array/intersectionBy.ts';
import { last } from '../../array/last.ts';
import { uniq } from '../../array/uniq.ts';
import { uniqBy } from '../../array/uniqBy.ts';
import { identity } from '../../function/identity.ts';
import { normalizeZero } from '../_internal/normalizeZero.ts';
import { toArray } from '../_internal/toArray.ts';
import type { ValueIteratee } from '../_internal/ValueIteratee.ts';
import { isArrayLikeObject } from '../predicate/isArrayLikeObject.ts';
import { iteratee as createIteratee } from '../util/iteratee.ts';

/**
 * Creates an array of unique values that are included in all given arrays, using an iteratee to compute equality.
 *
 * @template T, U
 * @param array - The array to inspect.
 * @param values - The values to compare.
 * @param iteratee - The iteratee invoked per element.
 * @returns Returns the new array of intersecting values.
 *
 * @example
 * intersectionBy([2.1, 1.2], [2.3, 3.4], Math.floor);
 * // => [2.1]
 */
export function intersectionBy<T, U>(
  array: ArrayLike<T> | null,
  values: ArrayLike<U>,
  iteratee: ValueIteratee<T | U>
): T[];

/**
 * Creates an array of unique values that are included in all given arrays, using an iteratee to compute equality.
 *
 * @template T, U, V
 * @param array - The array to inspect.
 * @param values1 - The first values to compare.
 * @param values2 - The second values to compare.
 * @param iteratee - The iteratee invoked per element.
 * @returns Returns the new array of intersecting values.
 *
 * @example
 * intersectionBy([2.1, 1.2], [2.3, 3.4], [2.5], Math.floor);
 * // => [2.1]
 */
export function intersectionBy<T, U, V>(
  array: ArrayLike<T> | null,
  values1: ArrayLike<U>,
  values2: ArrayLike<V>,
  iteratee: ValueIteratee<T | U | V>
): T[];

/**
 * Creates an array of unique values that are included in all given arrays, using an iteratee to compute equality.
 *
 * @template T, U, V, W
 * @param array - The array to inspect.
 * @param values1 - The first values to compare.
 * @param values2 - The second values to compare.
 * @param values - The other arrays to compare, and the iteratee to use.
 * @returns Returns the new array of intersecting values.
 *
 * @example
 * intersectionBy([2.1, 1.2], [2.3, 3.4], [2.5], [2.6, 1.7], Math.floor);
 * // => [2.1]
 */
export function intersectionBy<T, U, V, W>(
  array: ArrayLike<T> | null | undefined,
  values1: ArrayLike<U>,
  values2: ArrayLike<V>,
  ...values: Array<ArrayLike<W> | ValueIteratee<T | U | V | W>>
): T[];

/**
 * Creates an array of unique values that are included in all given arrays.
 *
 * @template T
 * @param [array] - The array to inspect.
 * @param values - The values to compare.
 * @returns Returns the new array of intersecting values.
 *
 * @example
 * intersectionBy([2, 1], [2, 3]);
 * // => [2]
 */
export function intersectionBy<T>(array?: ArrayLike<T> | null, ...values: Array<ArrayLike<T>>): T[];

/**
 * Creates an array of unique values that are included in all given arrays, using an iteratee to compute equality.
 *
 * @template T
 * @param values - The arrays to compare and the iteratee to use.
 * @returns Returns the new array of intersecting values.
 *
 * @example
 * intersectionBy([2.1, 1.2], [2.3, 3.4], Math.floor);
 * // => [2.1]
 */
export function intersectionBy<T>(...values: Array<ArrayLike<T> | ValueIteratee<T>>): T[];

/**
 * Returns the intersection of multiple arrays after applying the iteratee function to their elements.
 *
 * This function takes multiple arrays and an optional iteratee function (or property key)
 * to compare the elements after transforming them. It returns a new array containing the elements from
 * the first array that are present in all subsequent arrays after applying the iteratee to each element.
 * If no iteratee is provided, the identity function is used.
 *
 * If the first array is `null` or `undefined`, an empty array is returned.
 *
 * @template T
 * @param array - The first array to compare.
 * @param values - The arrays to compare, or the iteratee function.
 * @returns A new array containing the elements from the first array that are present
 *  in all subsequent arrays after applying the iteratee.
 *
 * @example
 * const array1 = [{ x: 1 }, { x: 2 }, { x: 3 }];
 * const array2 = [{ x: 2 }, { x: 3 }];
 * const result = intersectionBy(array1, array2, 'x');
 * // result will be [{ x: 2 }, { x: 3 }] since these elements have the same `x` property.
 *
 * @example
 * const array1 = [1.1, 2.2, 3.3];
 * const array2 = [2.3, 3.3];
 * const result = intersectionBy(array1, array2, Math.floor);
 * // result will be [2.3, 3.3] since it shares the same integer part when `Math.floor` is applied.
 */
export function intersectionBy<T>(array: any, ...values: any[]): T[] {
  if (!isArrayLikeObject(array)) {
    return [];
  }

  const lastValue = last(values);
  const hasIteratee = !isArrayLikeObject(lastValue);
  const count = hasIteratee ? values.length - 1 : values.length;
  const mapper = hasIteratee ? createIteratee(lastValue) : identity;
  // Lodash invokes the iteratee with a single argument; only a user-supplied function can observe the extras.
  const iteratee = typeof lastValue === 'function' ? (item: unknown) => mapper(item) : mapper;

  if (count <= 0) {
    // uniqBy normalizes `-0` to `0` to match Lodash
    return (uniqBy(toArray(array), iteratee) as T[]).map(normalizeZero);
  }

  // uniq normalizes `-0` to `0` to match Lodash; toArray alone would keep `-0`
  let result = uniq(toArray(array)) as T[];

  for (let i = 0; i < count; ++i) {
    const value = values[i];

    if (!isArrayLikeObject(value)) {
      return [];
    }

    result = intersectionByToolkit(result, toArray(value), iteratee);
  }

  return result;
}
