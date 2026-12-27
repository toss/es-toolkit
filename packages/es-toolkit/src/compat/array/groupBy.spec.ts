import { describe, expect, it } from 'vitest';
import * as lodashStable from 'es-toolkit/compat';
import { groupBy } from './groupBy';

describe('groupBy', () => {
  const array = [6.1, 4.2, 6.3];

  it('should transform keys by `iteratee`', () => {
    const actual = groupBy(array, Math.floor);
    expect(actual).toEqual({ 4: [4.2], 6: [6.1, 6.3] });
  });

  it('should use `_.identity` when `iteratee` is nullish', () => {
    const array = [6, 4, 6];
    // eslint-disable-next-line
    const values = [, null, undefined];
    const expected = lodashStable.map(values, lodashStable.constant({ 4: [4], 6: [6, 6] }));

    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    const actual = lodashStable.map(values, (value, index) => (index ? groupBy(array, value) : groupBy(array)));

    expect(actual).toEqual(expected);
  });

  it('should work with `_.property` shorthands', () => {
    const actual = groupBy(['one', 'two', 'three'], 'length');
    expect(actual).toEqual({ 3: ['one', 'two'], 5: ['three'] });
  });

  it('should only add values to own, not inherited, properties', () => {
    const actual = groupBy(array, n => (Math.floor(n) > 4 ? 'hasOwnProperty' : 'constructor'));

    expect(actual.constructor).toEqual([4.2]);
    expect(actual.hasOwnProperty).toEqual([6.1, 6.3]);
  });

  it('should work with a number for `iteratee`', () => {
    const array = [
      [1, 'a'],
      [2, 'a'],
      [2, 'b'],
    ];

    expect(groupBy(array, 0)).toStrictEqual({
      1: [[1, 'a']],
      2: [
        [2, 'a'],
        [2, 'b'],
      ],
    });
    expect(groupBy(array, 1)).toStrictEqual({
      a: [
        [1, 'a'],
        [2, 'a'],
      ],
      b: [[2, 'b']],
    });
  });

  it('should work with an object for `collection`', () => {
    const actual = groupBy({ a: 6.1, b: 4.2, c: 6.3 }, Math.floor);
    expect(actual).toEqual({ 4: [4.2], 6: [6.1, 6.3] });
  });

  it('should return empty object if null or undefined is passed', () => {
    expect(groupBy(undefined)).toEqual({});
    expect(groupBy(null)).toEqual({});
  });

  it('should call the iteratee with only the element, like lodash', () => {
    const args: unknown[][] = [];
    groupBy(['a', 'b'], (...rest: unknown[]) => {
      args.push(rest);
      return 'key';
    });
    expect(args).toEqual([['a'], ['b']]);

    // `parseInt` would treat an index as its radix
    expect(groupBy(['10', '11', '12'], parseInt)).toEqual({ 10: ['10'], 11: ['11'], 12: ['12'] });
  });

  it('should keep a `__proto__` key as an own property, like lodash', () => {
    const users = [
      { id: '__proto__', admin: true },
      { id: '__proto__', admin: false },
      { id: 'a', admin: false },
    ];
    const actual = groupBy(users, user => user.id);

    expect(Object.keys(actual)).toEqual(['__proto__', 'a']);
    expect(Object.getPrototypeOf(actual)).toBe(Object.prototype);
    expect(actual['__proto__' as string]).toEqual([users[0], users[1]]);
    expect(actual.a).toEqual([users[2]]);
    expect(actual.admin).toBe(undefined);
  });

  it('should keep a key that is converted to `__proto__` as an own property, like lodash', () => {
    const actual = groupBy([1], () => ['__proto__']);

    expect(Object.keys(actual)).toEqual(['__proto__']);
    expect(Object.getPrototypeOf(actual)).toBe(Object.prototype);
  });
});
