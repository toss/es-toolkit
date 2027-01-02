import { keys as getKeys } from './keys.ts';
import type { ObjectIteratee } from '../_internal/ObjectIteratee.ts';
import { identity } from '../function/identity.ts';
import { isObject } from '../predicate/isObject.ts';
import { iteratee as createIteratee } from '../util/iteratee.ts';

/**
 * Finds the key of the last element that matches the given predicate.
 *
 * This function determines the type of the predicate and delegates the search
 * to the appropriate helper function. It supports predicates as functions, objects,
 * arrays, or strings.
 *
 * @template T - The type of the object.
 * @param obj - The object to inspect.
 * @param predicate - The predicate to match.
 * @returns Returns the key of the matched element, else `undefined`.
 */
export function findLastKey<T>(obj: T | null | undefined, predicate?: ObjectIteratee<T>): string | undefined {
  if (!isObject(obj)) {
    return undefined;
  }

  const iteratee = createIteratee(predicate ?? identity);

  // `Object.keys` skips holes in a sparse array, but lodash visits every index.
  const keys = Array.isArray(obj) ? getKeys(obj) : Object.keys(obj);

  for (let i = keys.length - 1; i >= 0; i--) {
    const key = keys[i];

    if (iteratee(obj[key as keyof T], key, obj)) {
      return key;
    }
  }

  return undefined;
}
