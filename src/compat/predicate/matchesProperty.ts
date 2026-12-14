import { isMatch } from './isMatch.ts';
import { isPrimitive } from '../../predicate/isPrimitive.ts';
import { getTag } from '../_internal/getTag.ts';
import { isKey } from '../_internal/isKey.ts';
import { toKey } from '../_internal/toKey.ts';
import { cloneDeep } from '../object/cloneDeep.ts';
import { get } from '../object/get.ts';
import { has } from '../object/has.ts';
import type { PropertyPath } from '../types/PropertyPath.ts';
import { eq } from '../util/eq.ts';

/**
 * Creates a function that checks if a given target object matches a specific property value.
 *
 * @template T
 * @template V
 * @param path - The property path to check within the target object.
 * @param srcValue - The value to compare against the property value in the target object.
 * @returns Returns a function that takes a target object and returns
 *     `true` if the property value at the given path in the target object matches the provided value,
 *     otherwise returns `false`.
 *
 * @example
 * const checkName = matchesProperty('name', 'Alice');
 * console.log(checkName({ name: 'Alice' })); // true
 * console.log(checkName({ name: 'Bob' })); // false
 */
export function matchesProperty<T>(path: PropertyPath, srcValue: T): (value: any) => boolean;

/**
 * Creates a function that checks if a given target object matches a specific property value.
 *
 * @template T
 * @template V
 * @param path - The property path to check within the target object.
 * @param srcValue - The value to compare against the property value in the target object.
 * @returns Returns a function that takes a target object and returns
 *     `true` if the property value at the given path in the target object matches the provided value,
 *     otherwise returns `false`.
 *
 * @example
 * const checkNested = matchesProperty(['address', 'city'], 'New York');
 * console.log(checkNested({ address: { city: 'New York' } })); // true
 * console.log(checkNested({ address: { city: 'Los Angeles' } })); // false
 */
export function matchesProperty<T, V>(path: PropertyPath, srcValue: T): (value: V) => boolean;

/**
 * Creates a function that checks if a given target object matches a specific property value.
 *
 * The returned function takes a target object and determines if the property at the
 * specified path within the target object is equal to the given value.
 *
 * @param property - The property path to check within the target object.
 *     This can be a single property key or an array of property keys.
 * @param source - The value to compare against the property value in the target object.
 *
 * @returns A function that takes a target object and returns
 *     `true` if the property value at the given path in the target object matches the provided value,
 *     otherwise returns `false`.
 *
 * @example
 * // Using a single property key
 * const checkName = matchesProperty('name', 'Alice');
 * console.log(checkName({ name: 'Alice' })); // true
 * console.log(checkName({ name: 'Bob' })); // false
 *
 * // Using an array of property keys
 * const checkNested = matchesProperty(['address', 'city'], 'New York');
 * console.log(checkNested({ address: { city: 'New York' } })); // true
 * console.log(checkNested({ address: { city: 'Los Angeles' } })); // false
 */
export function matchesProperty<T, V>(property: PropertyPath, source: T): (target?: V) => boolean {
  switch (typeof property) {
    case 'object': {
      if (Object.is(property?.valueOf(), -0)) {
        property = '-0';
      }
      break;
    }
    case 'number': {
      property = toKey(property);
      break;
    }
  }

  source = cloneDeep(source);

  // Like lodash, a single key is compared with `===` when `source` is a primitive other than `NaN`.
  const isStrictComparison = isKey(property) && source === source;

  return function (target?: unknown) {
    const result = get(target, property as PropertyKey | PropertyKey[]);

    if (result === undefined) {
      return result === source && has(target, property as PropertyKey | PropertyKey[]);
    }

    if (source === undefined) {
      return result === undefined;
    }

    if (isPrimitive(source)) {
      // Like lodash, a primitive `source` is compared by value, so it never matches a plain object
      // such as `{ a: 1 }`. When lodash compares deeply instead of with `===`, a wrapper object such
      // as `new Number(1)` can still be equal to it.
      if (typeof result === 'object' && result !== null) {
        return !isStrictComparison && getTag(result) === getTag(source) && eq(result.valueOf(), source);
      }

      return eq(result, source);
    }

    return isMatch(result, source as object);
  };
}
