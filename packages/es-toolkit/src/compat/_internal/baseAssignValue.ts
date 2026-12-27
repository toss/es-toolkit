/**
 * Assigns `value` to `key` of `object` as an own property, even when `key` is `__proto__`.
 *
 * A plain assignment to `__proto__` replaces the prototype of `object` instead of adding a property.
 *
 * @param object - The object to modify.
 * @param key - The key to assign to.
 * @param value - The value to assign.
 */
export function baseAssignValue(object: any, key: PropertyKey, value: unknown): void {
  // oxlint-disable-next-line eqeqeq -- iteratees may return a non-string key that is converted to `__proto__`, such as `['__proto__']`
  if (key == '__proto__') {
    Object.defineProperty(object, key, {
      configurable: true,
      enumerable: true,
      value,
      writable: true,
    });
  } else {
    object[key] = value;
  }
}
