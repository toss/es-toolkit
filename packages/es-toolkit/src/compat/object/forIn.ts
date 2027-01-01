import { keysIn } from './keysIn.ts';
import { identity } from '../../function/identity.ts';

/**
 * Iterates over an object and invokes the `iteratee` function for each property.
 *
 * Iterates over string keyed properties including inherited properties.
 *
 * The iteration is terminated early if the `iteratee` function returns `false`.
 *
 * @template T - The type of the object
 * @param object - The object to iterate over
 * @param iteratee - The function invoked per iteration
 * @returns Returns the object
 *
 * @example
 * // Iterate over all properties including inherited ones
 * const obj = { a: 1, b: 2 };
 * forIn(obj, (value, key) => {
 *   console.log(key, value);
 * });
 * // Output: 'a' 1, 'b' 2
 *
 * // Early termination
 * forIn(obj, (value, key) => {
 *   console.log(key, value);
 *   return key !== 'a'; // stop after 'a'
 * });
 * // Output: 'a' 1
 */
export function forIn<T>(object: T, iteratee?: (value: T[keyof T], key: string, collection: T) => any): T;

/**
 * Iterates over an object and invokes the `iteratee` function for each property.
 *
 * Iterates over string keyed properties including inherited properties.
 *
 * The iteration is terminated early if the `iteratee` function returns `false`.
 *
 * @template T - The type of the object
 * @param object - The object to iterate over
 * @param iteratee - The function invoked per iteration
 * @returns Returns the object
 *
 * @example
 * // Iterate over all properties including inherited ones
 * const obj = { a: 1, b: 2 };
 * forIn(obj, (value, key) => {
 *   console.log(key, value);
 * });
 * // Output: 'a' 1, 'b' 2
 *
 * // Early termination
 * forIn(obj, (value, key) => {
 *   console.log(key, value);
 *   return key !== 'a'; // stop after 'a'
 * });
 * // Output: 'a' 1
 */
export function forIn<T>(
  object: T | null | undefined,
  iteratee?: (value: T[keyof T], key: string, collection: T) => any
): T | null | undefined;

/**
 * Iterates over an object and invokes the `iteratee` function for each property.
 *
 * Iterates over string keyed properties including inherited properties.
 *
 * The iteration is terminated early if the `iteratee` function returns `false`.
 *
 * @template T - The type of the object
 * @param object - The object to iterate over
 * @param iteratee - The function invoked per iteration
 * @returns Returns the object
 *
 * @example
 * // Iterate over all properties including inherited ones
 * const obj = { a: 1, b: 2 };
 * forIn(obj, (value, key) => {
 *   console.log(key, value);
 * });
 * // Output: 'a' 1, 'b' 2
 *
 * // Early termination
 * forIn(obj, (value, key) => {
 *   console.log(key, value);
 *   return key !== 'a'; // stop after 'a'
 * });
 * // Output: 'a' 1
 */
export function forIn<T>(
  object: T | null | undefined,
  iteratee: (value: T[keyof T], key: string, collection: T) => any = identity
): T | null | undefined {
  if (object == null) {
    return object;
  }

  if (typeof iteratee !== 'function') {
    iteratee = identity;
  }

  // `for...in` skips holes in a sparse array, but lodash visits every index.
  if (Array.isArray(object)) {
    const keys = keysIn(object);

    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const result = iteratee(object[key as keyof T], key, object);

      if (result === false) {
        break;
      }
    }

    return object;
  }

  for (const key in object) {
    const result = iteratee(object[key as keyof T], key, object);

    if (result === false) {
      break;
    }
  }

  return object;
}
