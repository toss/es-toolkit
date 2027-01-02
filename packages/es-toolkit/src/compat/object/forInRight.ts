import { keysIn } from './keysIn.ts';
import { identity } from '../../function/identity.ts';

/**
 * Iterates over an object in reverse order and invokes the `iteratee` function for each property.
 *
 * Iterates over string keyed properties including inherited properties in reverse order.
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
 * forInRight(obj, (value, key) => {
 *   console.log(key, value);
 * });
 * // Output: 'b' 2, 'a' 1
 *
 * // Early termination
 * forInRight(obj, (value, key) => {
 *   console.log(key, value);
 *   return key !== 'a'; // stop after 'a'
 * });
 * // Output: 'b' 2
 */
export function forInRight<T>(object: T, iteratee?: (value: T[keyof T], key: string, collection: T) => any): T;

/**
 * Iterates over an object in reverse order and invokes the `iteratee` function for each property.
 *
 * Iterates over string keyed properties including inherited properties in reverse order.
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
 * forInRight(obj, (value, key) => {
 *   console.log(key, value);
 * });
 * // Output: 'b' 2, 'a' 1
 *
 * // Early termination
 * forInRight(obj, (value, key) => {
 *   console.log(key, value);
 *   return key !== 'a'; // stop after 'a'
 * });
 * // Output: 'b' 2
 */
export function forInRight<T>(
  object: T | null | undefined,
  iteratee?: (value: T[keyof T], key: string, collection: T) => any
): T | null | undefined;

/**
 * Iterates over an object in reverse order and invokes the `iteratee` function for each property.
 *
 * Iterates over string keyed properties including inherited properties in reverse order.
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
 * forInRight(obj, (value, key) => {
 *   console.log(key, value);
 * });
 * // Output: 'b' 2, 'a' 1
 *
 * // Early termination
 * forInRight(obj, (value, key) => {
 *   console.log(key, value);
 *   return key !== 'a'; // stop after 'a'
 * });
 * // Output: 'b' 2
 */
export function forInRight<T>(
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
  const keys: string[] = Array.isArray(object) ? keysIn(object) : [];

  if (!Array.isArray(object)) {
    for (const key in object) {
      keys.push(key);
    }
  }

  for (let i = keys.length - 1; i >= 0; i--) {
    const key = keys[i];
    const result = iteratee(object[key as keyof T], key, object);

    if (result === false) {
      break;
    }
  }

  return object;
}
