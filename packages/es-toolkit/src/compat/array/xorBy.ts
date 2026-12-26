import { last } from './last.ts';
import { uniq } from './uniq.ts';
import { identity } from '../../function/identity.ts';
import { normalizeZero } from '../_internal/normalizeZero.ts';
import type { ValueIteratee } from '../_internal/ValueIteratee.ts';
import { isArrayLikeObject } from '../predicate/isArrayLikeObject.ts';
import { iteratee } from '../util/iteratee.ts';

/**
 * This method is like `xor` except that it accepts `iteratee` which is
 * invoked for each element of each `arrays` to generate the criterion by which
 * uniqueness is computed. The iteratee is invoked with one argument: (value).
 *
 * @template T
 * @param arrays - The arrays to inspect.
 * @param [iteratee] - The iteratee invoked per element.
 * @returns Returns the new array of values.
 *
 * @example
 * xorBy([2.1, 1.2], [4.3, 2.4], Math.floor);
 * // => [1.2, 4.3]
 *
 * @example
 * xorBy([{ 'x': 1 }], [{ 'x': 2 }, { 'x': 1 }], 'x');
 * // => [{ 'x': 2 }]
 */
export function xorBy<T>(arrays: ArrayLike<T> | null | undefined, iteratee?: ValueIteratee<T>): T[];

/**
 * This method is like `xor` except that it accepts `iteratee` which is
 * invoked for each element of each `arrays` to generate the criterion by which
 * uniqueness is computed. The iteratee is invoked with one argument: (value).
 *
 * @template T
 * @param arrays - The first array to inspect.
 * @param arrays2 - The second array to inspect.
 * @param [iteratee] - The iteratee invoked per element.
 * @returns Returns the new array of values.
 *
 * @example
 * xorBy([2.1, 1.2], [4.3, 2.4], Math.floor);
 * // => [1.2, 4.3]
 */
export function xorBy<T>(
  arrays: ArrayLike<T> | null | undefined,
  arrays2: ArrayLike<T> | null | undefined,
  iteratee?: ValueIteratee<T>
): T[];

/**
 * This method is like `xor` except that it accepts `iteratee` which is
 * invoked for each element of each `arrays` to generate the criterion by which
 * uniqueness is computed. The iteratee is invoked with one argument: (value).
 *
 * @template T
 * @param arrays - The first array to inspect.
 * @param arrays2 - The second array to inspect.
 * @param arrays3 - The third array to inspect.
 * @param iteratee - The iteratee invoked per element.
 * @returns Returns the new array of values.
 *
 * @example
 * xorBy([1.2, 2.3], [3.4, 4.5], [5.6, 6.7], Math.floor);
 * // => [1.2, 2.3, 3.4, 4.5, 5.6, 6.7]
 */
export function xorBy<T>(
  arrays: ArrayLike<T> | null | undefined,
  arrays2: ArrayLike<T> | null | undefined,
  arrays3: ArrayLike<T> | null | undefined,
  ...iteratee: Array<ValueIteratee<T> | ArrayLike<T> | null | undefined>
): T[];

/**
 * Computes the symmetric difference between two arrays using a custom mapping function.
 * The symmetric difference is the set of elements which are in either of the arrays,
 * but not in their intersection, determined by the result of the mapping function.
 *
 * @template T - Type of elements in the input arrays.
 * @template U - Type of the values returned by the mapping function.
 *
 * @param values - The arrays to inspect, or the function to map array elements to comparison values.
 * @returns An array containing the elements that are present in either `arr1` or `arr2` but not in both, based on the values returned by the mapping function.
 *
 * @example
 * // Custom mapping function for objects with an 'id' property
 * const idMapper = obj => obj.id;
 * xorBy([{ id: 1 }, { id: 2 }], [{ id: 2 }, { id: 3 }], idMapper);
 * // Returns [{ id: 1 }, { id: 3 }]
 */
export function xorBy<T>(...values: Array<ArrayLike<T> | null | undefined | ValueIteratee<T>>): T[] {
  const lastValue = last(values);

  let mapper = identity;

  if (!isArrayLikeObject(lastValue) && lastValue != null) {
    mapper = iteratee(lastValue);
    values = values.slice(0, -1);
  }

  const arrays = values.filter(isArrayLikeObject) as [any];

  if (arrays.length < 2) {
    return uniq(arrays[0]);
  }

  // For each key, remember the first value that produced it and the index of the
  // array it came from. Once the key shows up in a second array, mark it as shared.
  const entries = new Map<unknown, { value: T; arrayIndex: number }>();

  for (let i = 0; i < arrays.length; i++) {
    const array = arrays[i];

    for (let j = 0; j < array.length; j++) {
      const value = array[j];
      const key = mapper(value);
      const entry = entries.get(key);

      if (entry === undefined) {
        entries.set(key, { value, arrayIndex: i });
      } else if (entry.arrayIndex !== i) {
        entry.arrayIndex = -1;
      }
    }
  }

  const result: T[] = [];

  for (const entry of entries.values()) {
    if (entry.arrayIndex !== -1) {
      result.push(normalizeZero(entry.value));
    }
  }

  return result;
}
