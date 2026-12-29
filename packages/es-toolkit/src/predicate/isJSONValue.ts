/**
 * The functions isJSONValue, isJSONArray, and isJSONObject are grouped in this file
 * to prevent any circular dependency issues.
 */
import { isPlainObject } from './isPlainObject.ts';

/**
 * Checks if a given value is a valid JSON value.
 *
 * A valid JSON value can be:
 * - null
 * - a JSON object (an object with string keys and valid JSON values)
 * - a JSON array (an array of valid JSON values)
 * - a string
 * - a finite number
 * - a boolean
 *
 * @param value - The value to check.
 * @returns True if the value is a valid JSON value, otherwise false.
 *
 * @example
 * console.log(isJSONValue(null)); // true
 * console.log(isJSONValue({ key: "value" })); // true
 * console.log(isJSONValue([1, 2, 3])); // true
 * console.log(isJSONValue("Hello")); // true
 * console.log(isJSONValue(42)); // true
 * console.log(isJSONValue(true)); // true
 * console.log(isJSONValue(undefined)); // false
 * console.log(isJSONValue(() => {})); // false
 */
export function isJSONValue(value: unknown): value is Record<string, any> | any[] | string | number | boolean | null {
  return isJSONValueAt(value, 0);
}

/**
 * A circular reference makes the depth grow without end. So the arrays and
 * objects on the current path are tracked only below this depth, and a
 * normal value pays no extra cost.
 */
const MAX_UNTRACKED_DEPTH = 1000;

/**
 * `path` holds the arrays and objects below `MAX_UNTRACKED_DEPTH` that
 * contain `value`. A value that is already on the path is a circular
 * reference, which JSON cannot hold.
 */
function isJSONValueAt(value: unknown, depth: number, path?: Set<object>): boolean {
  switch (typeof value) {
    case 'object': {
      return value === null || isJSONArrayAt(value, depth, path) || isJSONObjectAt(value, depth, path);
    }
    case 'number': {
      // `JSON.stringify` turns `NaN` and `Infinity` into `null`.
      return Number.isFinite(value);
    }
    case 'string':
    case 'boolean': {
      return true;
    }
    default: {
      return false;
    }
  }
}

/**
 * Checks if a given value is a valid JSON array.
 *
 * A valid JSON array is defined as an array where all items are valid JSON values.
 *
 * @param value - The value to check.
 * @returns True if the value is a valid JSON array, otherwise false.
 *
 * @example
 * console.log(isJSONArray([1, 2, 3])); // true
 * console.log(isJSONArray(["string", null, true])); // true
 * console.log(isJSONArray([1, 2, () => {}])); // false
 * console.log(isJSONArray("not an array")); // false
 */
export function isJSONArray(value: unknown): value is any[] {
  return isJSONArrayAt(value, 0);
}

function isJSONArrayAt(value: unknown, depth: number, path?: Set<object>): boolean {
  if (!Array.isArray(value)) {
    return false;
  }

  if (depth > MAX_UNTRACKED_DEPTH) {
    path ??= new Set();

    if (path.has(value)) {
      return false;
    }

    path.add(value);
  }

  for (let i = 0; i < value.length; i++) {
    if (!isJSONValueAt(value[i], depth + 1, path)) {
      return false;
    }
  }

  path?.delete(value);

  return true;
}

/**
 * Checks if a value is a JSON object.
 *
 * A valid JSON object is defined as an object with string keys and valid JSON values.
 *
 * @param obj The value to check.
 * @returns True if `obj` is a JSON object, false otherwise.
 *
 * @example
 * isJSONObject({ nested: { boolean: true, array: [1, 2, 3], string: 'test', null: null } }); // true
 * isJSONObject({ regexp: /test/ }); // false
 * isJSONObject(123); // false
 */
export function isJSONObject(obj: unknown): obj is Record<string, any> {
  return isJSONObjectAt(obj, 0);
}

function isJSONObjectAt(obj: unknown, depth: number, path?: Set<object>): boolean {
  if (!isPlainObject(obj)) {
    return false;
  }

  if (depth > MAX_UNTRACKED_DEPTH) {
    path ??= new Set();

    if (path.has(obj)) {
      return false;
    }

    path.add(obj);
  }

  const keys = Reflect.ownKeys(obj);

  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const value = obj[key];

    if (typeof key !== 'string') {
      return false;
    }

    if (!isJSONValueAt(value, depth + 1, path)) {
      return false;
    }
  }

  path?.delete(obj);

  return true;
}
