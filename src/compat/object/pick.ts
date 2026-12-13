import { get } from './get.ts';
import { has } from './has.ts';
import { set } from './set.ts';
import { hasOwn } from '../_internal/hasOwn.ts';
import type { Many } from '../_internal/Many.ts';
import { toKey } from '../_internal/toKey.ts';
import { isArrayLike } from '../predicate/isArrayLike.ts';
import { isNil } from '../predicate/isNil.ts';
import type { PropertyPath } from '../types/PropertyPath.ts';

/**
 * Creates a new object composed of the picked object properties.
 *
 * @template T - The type of object.
 * @template U - The type of keys to pick.
 * @param object - The object to pick keys from.
 * @param props - An array of keys to be picked from the object.
 * @returns A new object with the specified keys picked.
 *
 * @example
 * const obj = { a: 1, b: 2, c: 3 };
 * const result = pick(obj, ['a', 'c']);
 * // result will be { a: 1, c: 3 }
 */
export function pick<T extends object, U extends keyof T>(object: T, ...props: Array<Many<U>>): Pick<T, U>;

/**
 * Creates a new object composed of the picked object properties.
 *
 * @template T - The type of object.
 * @param object - The object to pick keys from.
 * @param props - An array of keys to be picked from the object.
 * @returns A new object with the specified keys picked.
 *
 * @example
 * const obj = { a: 1, b: 2, c: 3 };
 * const result = pick(obj, ['a', 'c']);
 * // result will be { a: 1, c: 3 }
 */
export function pick<T>(object: T | null | undefined, ...props: Array<Many<PropertyPath>>): Partial<T>;

/**
 * Creates a new object composed of the picked object properties.
 *
 * This function takes an object and an array of keys, and returns a new object that
 * includes only the properties corresponding to the specified keys.
 *
 * @template T - The type of object.
 * @template U - The type of keys to pick.
 * @param object - The object to pick keys from.
 * @param props - An array of keys to be picked from the object. received keys goes through a flattening process before being used.
 * @returns A new object with the specified keys picked.
 *
 * @example
 * const obj = { a: 1, b: 2, c: 3 };
 * const result = pick(obj, ['a', 'c']);
 * // result will be { a: 1, c: 3 }
 *
 * // each path can be passed individually as an argument
 * const obj = { a: 1, b: 2, c: 3 };
 * const result = pick(obj, 'a', 'c');
 * // result will be { a: 1, c: 3 }
 *
 * // pick a key over a path
 * const obj = { 'a.b': 1, a: { b: 2 } };
 * const result = pick(obj, 'a.b');
 * // result will be { 'a.b': 1 }
 */
export function pick<T extends object, U extends keyof T>(
  object: any,
  ...keysArr: Array<Many<U>> | Array<Many<PropertyPath>>
): Pick<T, U> | Partial<T> {
  if (isNil(object)) {
    return {};
  }

  const result: any = {};

  for (let i = 0; i < keysArr.length; i++) {
    let keys = keysArr[i];
    switch (typeof keys) {
      case 'object': {
        if (!Array.isArray(keys)) {
          if (isArrayLike(keys)) {
            // eslint-disable-next-line
            // @ts-ignore
            keys = Array.from(keys) as PropertyKey[];
          } else {
            keys = [keys];
          }
        }
        break;
      }
      case 'string':
      case 'symbol':
      case 'number': {
        keys = [keys];
        break;
      }
    }

    for (let key of keys) {
      // Like lodash, objects other than arrays, such as an object with a custom `toString`, are used as string paths.
      if (typeof key === 'object' && key !== null && !Array.isArray(key)) {
        key = toKey(key);
      }

      const value = get(object, key);

      if (value === undefined && !has(object, key)) {
        continue;
      }

      if (typeof key === 'string' && hasOwn(object, key)) {
        result[key] = object[key];
      } else {
        set(result, key, value);
      }
    }
  }

  return result;
}
