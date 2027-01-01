import { describe, expect, it } from 'vitest';
import { mapKeys } from './mapKeys';

describe('mapKeys', () => {
  const array = [1, 2];
  const object = { a: 1, b: 2 };

  it('should map keys in `object` to a new object', () => {
    const actual = mapKeys(object, String);
    expect(actual).toEqual({ 1: 1, 2: 2 });
  });

  it('should treat arrays like objects', () => {
    const actual = mapKeys(array, String);
    expect(actual).toEqual({ 1: 1, 2: 2 });
  });

  it('should work with `_.property` shorthands', () => {
    const actual = mapKeys({ a: { b: 'c' } }, 'b');
    expect(actual).toEqual({ c: { b: 'c' } });
  });

  it('should use `_.identity` when `iteratee` is nullish', () => {
    const object = { a: 1, b: 2 };
    // eslint-disable-next-line no-sparse-arrays
    const values = [, null, undefined];
    const expected = values.map(() => ({ 1: 1, 2: 2 }));

    // eslint-disable-next-line
    // @ts-ignore
    const actual = values.map((value, index) => (index ? mapKeys(object, value) : mapKeys(object)));

    expect(actual).toEqual(expected);
  });

  it('should return empty object when object is null', () => {
    expect(mapKeys(null)).toEqual({});
  });

  it('should return empty object when object is undefined', () => {
    expect(mapKeys(undefined)).toEqual({});
  });

  it('should keep an own `__proto__` key instead of using it as the prototype, like lodash', () => {
    const source = JSON.parse('{"__proto__": {"isAdmin": true}, "x": 1}');
    const result: any = mapKeys(source, (_value, key) => key);

    expect(Object.keys(result)).toEqual(['__proto__', 'x']);
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
    expect(result.isAdmin).toBeUndefined();
    expect(Object.getOwnPropertyDescriptor(result, '__proto__')?.value).toEqual({ isAdmin: true });
  });
  it('should visit holes in a sparse array as `undefined`', () => {
    const array = [1];
    array[2] = 3;
    const args: unknown[][] = [];

    mapKeys(array, (value, key) => {
      args.push([value, key]);

      return key;
    });

    expect(args).toEqual([
      [1, '0'],
      [undefined, '1'],
      [3, '2'],
    ]);
  });
});
