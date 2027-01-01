import { shuffle as shuffleToolkit } from '../../array/shuffle.ts';
import { toArray } from '../_internal/toArray.ts';
import { values } from '../object/values.ts';
import { isArray } from '../predicate/isArray.ts';
import { isArrayLike } from '../predicate/isArrayLike.ts';
import { isNil } from '../predicate/isNil.ts';
import { isObjectLike } from '../predicate/isObjectLike.ts';

/**
 * Randomizes the order of elements in an `array` using the Fisher-Yates algorithm.
 *
 * This function takes an `array` and returns a new `array` with its elements shuffled in a random order.
 *
 * @template T - The type of elements in the `array`.
 * @param array - The `array` to shuffle.
 * @returns A new `array` with its elements shuffled in random order.
 */
export function shuffle<T>(array: ArrayLike<T> | null | undefined): T[];

/**
 * Randomizes the order of elements in an `object` using the Fisher-Yates algorithm.
 *
 * This function takes an `object` and returns a new `object` with its values shuffled in a random order.
 *
 * @template T - The type of elements in the `object`.
 * @param object - The `object` to shuffle.
 * @returns A new `Array` with the values of the `object` shuffled in a random order.
 */
export function shuffle<T extends object>(object: T | null | undefined): Array<T[keyof T]>;

/**
 * Randomizes the order of elements in an `collection` using the Fisher-Yates algorithm.
 *
 * This function takes an `collection` and returns a new `collection` with its elements shuffled in a random order.
 *
 * @template T - The type of elements in the `collection`.
 * @param collection - The `collection` to shuffle.
 * @returns A new `collection` with its elements shuffled in random order.
 */
export function shuffle<T>(collection: ArrayLike<T> | T | null | undefined): T[] | Array<T[keyof T]> {
  if (isNil(collection)) {
    return [];
  }

  if (isArray(collection)) {
    return shuffleToolkit(collection);
  }

  if (isArrayLike(collection)) {
    return shuffleToolkit(toArray(collection));
  }

  if (isObjectLike(collection)) {
    return shuffleToolkit(values(collection as Record<PropertyKey, T[keyof T]>));
  }

  return [];
}
