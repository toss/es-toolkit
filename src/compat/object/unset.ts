import { get } from './get.ts';
import { isUnsafeProperty } from '../../_internal/isUnsafeProperty.ts';
import { isUnsafeToWriteProperty } from '../../_internal/isUnsafeToWriteProperty.ts';
import { hasOwn } from '../_internal/hasOwn.ts';
import { isDeepKey } from '../_internal/isDeepKey.ts';
import { toKey } from '../_internal/toKey.ts';
import { toPath } from '../util/toPath.ts';

/**
 * Removes the property at the given path of the object.
 *
 * @param obj - The object to modify.
 * @param path - The path of the property to unset.
 * @returns Returns true if the property is deleted, else false.
 *
 * @example
 * const obj = { a: { b: { c: 42 } } };
 * unset(obj, 'a.b.c'); // true
 * console.log(obj); // { a: { b: {} } }
 *
 * @example
 * const obj = { a: { b: { c: 42 } } };
 * unset(obj, ['a', 'b', 'c']); // true
 * console.log(obj); // { a: { b: {} } }
 */
export function unset(obj: any, path: PropertyKey | readonly PropertyKey[]): boolean {
  if (obj == null) {
    return true;
  }

  switch (typeof path) {
    case 'symbol':
    case 'number': {
      try {
        delete obj[toKey(path)];
        return true;
      } catch (e) {
        return false;
      }
    }
    case 'object': {
      if (Array.isArray(path)) {
        return unsetWithPath(obj, path);
      }

      // Like lodash, other values such as an object with a custom `toString` are used as string paths.
      return unset(obj, toKey(path));
    }
    case 'string': {
      if (obj?.[path] === undefined && isDeepKey(path) && !hasOwn(obj, path)) {
        return unsetWithPath(obj, toPath(path));
      }

      if (isUnsafeProperty(path)) {
        return false;
      }

      try {
        delete obj[path];
        return true;
      } catch (e) {
        return false;
      }
    }
  }
}

function unsetWithPath(obj: any, path: readonly PropertyKey[]): boolean {
  const keys = path.map(key => toKey(key));
  const parentKeys = keys.slice(0, -1);
  const lastKey = keys[keys.length - 1];

  if (parentKeys.some(key => isUnsafeToWriteProperty(key))) {
    return false;
  }

  const parent = keys.length === 1 ? obj : get(obj, parentKeys);

  if (parent == null) {
    return true;
  }

  if (isUnsafeProperty(lastKey)) {
    return false;
  }

  try {
    delete parent[lastKey];
    return true;
  } catch (e) {
    return false;
  }
}
