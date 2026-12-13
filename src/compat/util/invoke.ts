import { toPath } from './toPath.ts';
import { flatten } from '../../array/flatten.ts';
import { isKey } from '../_internal/isKey.ts';
import { toKey } from '../_internal/toKey.ts';
import { last } from '../array/last.ts';
import { get } from '../object/get.ts';

/**
 * Invokes the method at `path` of `object` with the given arguments.
 *
 * @param object - The object to query.
 * @param path - The path of the method to invoke.
 * @param args - The arguments to invoke the method with.
 * @returns Returns the result of the invoked method.
 *
 * @example
 * const object = {
 *   a: {
 *     b: function (x, y) {
 *       return x + y;
 *     }
 *   }
 * };
 *
 * invoke(object, 'a.b', [1, 2]); // => 3
 * invoke(object, ['a', 'b'], [1, 2]); // => 3
 */
export function invoke(object: any, path: PropertyKey | readonly PropertyKey[], ...args: any[]): any {
  args = flatten(args, 1);

  if (object == null) {
    return;
  }

  switch (typeof path) {
    case 'string': {
      // Like lodash, a string that is an own key or does not look like a deep path is a single key.
      if (isKey(path, object)) {
        return invokeImpl(object, [path], args);
      }
      return invokeImpl(object, toPath(path), args);
    }
    case 'number':
    case 'symbol': {
      return invokeImpl(object, [path], args);
    }
    default: {
      if (Array.isArray(path)) {
        return invokeImpl(object, path, args);
      } else {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        return invokeImpl(object, [path], args);
      }
    }
  }
}

function invokeImpl(object: unknown, path: PropertyKey[], args: any[]) {
  if (path.length === 1) {
    const func = get(object, toKey(path[0]));
    return func?.apply(object, args);
  }

  const parent = get(object, path.slice(0, -1));

  if (parent == null) {
    return undefined;
  }

  const func = get(parent, toKey(last(path)));
  return func?.apply(parent, args);
}
