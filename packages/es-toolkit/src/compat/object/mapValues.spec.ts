import { describe, expect, it } from 'vitest';
import { mapValues } from './mapValues';
import { isEqual } from '../../predicate/isEqual';

describe('mapValues', () => {
  const array = [1, 2];
  const object = { a: 1, b: 2 };

  it('should map values in `object` to a new object', () => {
    const actual = mapValues(object, String);
    expect(actual).toEqual({ a: '1', b: '2' });
  });
  it('should treat arrays like objects', () => {
    const actual = mapValues(array, String);
    expect(actual).toEqual({ 0: '1', 1: '2' });
  });

  it('should work with `_.property` shorthands', () => {
    const actual = mapValues({ a: { b: 2 } }, 'b');
    expect(actual).toEqual({ a: 2 });
  });

  it('should use `_.identity` when `iteratee` is nullish', () => {
    const object = { a: 1, b: 2 };
    // eslint-disable-next-line
    const values = [, null, undefined];
    const expected = values.map(() => [true, false]);

    const actual = values.map((value, index) => {
      // eslint-disable-next-line
      // @ts-ignore
      const result = index ? mapValues(object, value) : mapValues(object);
      return [isEqual(result, object), result === object];
    });

    expect(actual).toEqual(expected);
  });

  it('should return empty object when object is null', () => {
    expect(mapValues(null)).toEqual({});
  });

  it('should return empty object when object is undefined', () => {
    expect(mapValues(undefined)).toEqual({});
  });

  it('should keep an own `__proto__` key instead of using it as the prototype, like lodash', () => {
    const source = JSON.parse('{"__proto__": {"isAdmin": true}, "x": 1}');
    const result: any = mapValues(source, value => value);

    expect(Object.keys(result)).toEqual(['__proto__', 'x']);
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
    expect(result.isAdmin).toBeUndefined();
    expect(Object.getOwnPropertyDescriptor(result, '__proto__')?.value).toEqual({ isAdmin: true });
  });
  it('should visit holes in a sparse array as `undefined`', () => {
    const array = [1];
    array[2] = 3;
    const args: unknown[][] = [];

    mapValues(array, (value, key) => {
      args.push([value, key]);

      return value;
    });

    expect(args).toEqual([
      [1, '0'],
      [undefined, '1'],
      [3, '2'],
    ]);
  });
});
