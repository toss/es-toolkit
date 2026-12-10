/**
 * Sets a property on an object, defining `__proto__` as an own data property
 * instead of invoking the `Object.prototype.__proto__` setter.
 *
 * @param target - The object on which to set the property.
 * @param key - The property key to set.
 * @param value - The value to assign.
 * @internal
 */
export function setProperty(target: any, key: PropertyKey, value: any): void {
  if (key === '__proto__') {
    // Assigning to `__proto__` invokes the prototype setter instead of defining an own property.
    Object.defineProperty(target, key, {
      value,
      writable: true,
      enumerable: true,
      configurable: true,
    });
  } else {
    target[key] = value;
  }
}
