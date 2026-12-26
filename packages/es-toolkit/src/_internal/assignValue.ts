import { isUnsafeProperty } from './isUnsafeProperty.ts';

/**
 * Assigns a value to an object's property without triggering the
 * `__proto__` setter.
 *
 * A plain `object[key] = value` assignment with `key === '__proto__'` invokes
 * the inherited `Object.prototype.__proto__` setter and replaces the object's
 * prototype, which enables prototype pollution. This helper instead writes such
 * keys with `Object.defineProperty`, creating an ordinary own property and
 * leaving the object's prototype untouched. All other keys are assigned
 * normally.
 *
 * @param object - The object to write to.
 * @param key - The property key to assign.
 * @param value - The value to assign.
 * @internal
 */
export function assignValue(object: any, key: PropertyKey, value: any): void {
  if (isUnsafeProperty(key)) {
    Object.defineProperty(object, key, {
      configurable: true,
      enumerable: true,
      writable: true,
      value,
    });
  } else {
    object[key] = value;
  }
}
