import { describe, expect, it } from 'vitest';
import { zipObject } from './zipObject';
import { each } from '..';

describe('zipObject', () => {
  const object = { barney: 36, fred: 40 };
  it(`should zip together key/value arrays into an object`, () => {
    const actual = zipObject(['barney', 'fred'], [36, 40]);
    expect(actual).toEqual(object);
  });

  it(`should ignore extra \`values\``, () => {
    expect(zipObject(['a'], [1, 2])).toEqual({ a: 1 });
  });

  it(`should assign \`undefined\` values for extra \`keys\``, () => {
    expect(zipObject(['a', 'b'], [1])).toEqual({ a: 1, b: undefined });
  });

  it(`should not support deep paths`, () => {
    each(['a.b.c', ['a', 'b', 'c']], (path, index) => {
      const expected = index ? { 'a,b,c': 1 } : { 'a.b.c': 1 };
      // @ts-expect-error - invalid argument
      expect(zipObject([path], [1])).toEqual(expected);
    });
  });

  it('should return an empty object if no keys are provided', () => {
    expect(zipObject([])).toEqual({});
  });

  it('should return an empty object if no values are provided', () => {
    expect(zipObject(['a', 'b'])).toEqual({});
  });

  it('should return an empty object if no keys and no values are provided', () => {
    expect(zipObject([], [])).toEqual({});
  });

  it('should handle undefined parameters with default values', () => {
    expect(zipObject()).toEqual({});
    expect(zipObject(undefined)).toEqual({});
  });

  it('should treat null keys and values as empty arrays', () => {
    // @ts-expect-error - invalid argument
    expect(zipObject(null)).toEqual({});
    // @ts-expect-error - invalid argument
    expect(zipObject(null, null)).toEqual({});
    // @ts-expect-error - invalid argument
    expect(zipObject(null, [1, 2])).toEqual({});
    // @ts-expect-error - invalid argument
    expect(zipObject(['a', 'b'], null)).toEqual({ a: undefined, b: undefined });
  });

  it('should keep an own `__proto__` key instead of using it as the prototype, like lodash', () => {
    const result: any = zipObject(['__proto__', 'x'], [{ isAdmin: true }, 1]);

    expect(Object.keys(result)).toEqual(['__proto__', 'x']);
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
    expect(result.isAdmin).toBeUndefined();
    expect(Object.getOwnPropertyDescriptor(result, '__proto__')?.value).toEqual({ isAdmin: true });
  });
});
