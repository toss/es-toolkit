import { describe, expect, it } from 'vitest';
import { zipObject } from './zipObject';

describe('zipObject', () => {
  it('creates an object from two arrays of keys and values', () => {
    expect(zipObject(['a', 'b', 'c'], [1, 2, 3])).toEqual({ a: 1, b: 2, c: 3 });

    expect(zipObject(['a', 'b', 'c'], [1, 2])).toEqual({ a: 1, b: 2, c: undefined });

    expect(zipObject(['a', 'b'], [1, 2, 3])).toEqual({ a: 1, b: 2 });
  });

  it('skips a `__proto__` key instead of using it as the prototype', () => {
    const result: any = zipObject<string, unknown>(['a', '__proto__', 'b'], [1, { isAdmin: true }, 2]);

    expect(Object.keys(result)).toEqual(['a', 'b']);
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
    expect(result.isAdmin).toBeUndefined();
  });
});
