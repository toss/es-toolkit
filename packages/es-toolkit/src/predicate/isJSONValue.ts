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
  return isJSONValueImpl(value, new Set());
}

function isJSONValueImpl(value: unknown, ancestors: Set<object>): boolean {
  switch (typeof value) {
    case 'object': {
      return value === null || isJSONArrayImpl(value, ancestors) || isJSONObjectImpl(value, ancestors);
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
  return isJSONArrayImpl(value, new Set());
}

function isJSONArrayImpl(value: unknown, ancestors: Set<object>): boolean {
  if (!Array.isArray(value) || ancestors.has(value)) {
    return false;
  }

  ancestors.add(value);

  const result = value.every(item => isJSONValueImpl(item, ancestors));

  ancestors.delete(value);

  return result;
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
  return isJSONObjectImpl(obj, new Set());
}

function isJSONObjectImpl(obj: unknown, ancestors: Set<object>): boolean {
  if (!isPlainObject(obj) || ancestors.has(obj)) {
    return false;
  }

  ancestors.add(obj);

  const keys = Reflect.ownKeys(obj);

  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const value = obj[key];

    if (typeof key !== 'string' || !isJSONValueImpl(value, ancestors)) {
      ancestors.delete(obj);

      return false;
    }
  }

  ancestors.delete(obj);

  return true;
}
