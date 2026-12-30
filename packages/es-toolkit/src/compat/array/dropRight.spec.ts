import { describe, expect, it } from 'vitest';
import { dropRight } from './dropRight';
import { args } from '../_internal/args';
import { falsey } from '../_internal/falsey';

/**
 * @see https://github.com/lodash/lodash/blob/6a2cc1dfcf7634fea70d1bc5bd22db453df67b42/test/dropRight.spec.js#L1
 */
describe('dropRight', () => {
  const array = [1, 2, 3];

  it('should drop the last two elements', () => {
    expect(dropRight(array, 2)).toEqual([1]);
  });

  it('should treat falsey `n` values, except `undefined`, as `0`', () => {
    const expected = falsey.map(value => (value === undefined ? [1, 2] : array));
    const actual = falsey.map(value => dropRight(array, value as any));

    expect(actual).toEqual(expected);
  });

  it('should return all elements when `n` < `1`', () => {
    [0, -1, -Infinity].forEach(n => {
      expect(dropRight(array, n)).toEqual(array);
    });
  });

  it('should return an empty array when `n` >= `length`', () => {
    [3, 4, 2 ** 32, Infinity].forEach(n => {
      expect(dropRight(array, n)).toEqual([]);
    });
  });

  it('should coerce `n` to an integer', () => {
    expect(dropRight(array, 1.6)).toEqual([1, 2]);
  });

  it('should return an empty array when the collection is null or undefined', () => {
    expect(dropRight(null, 2)).toEqual([]);
  });

  it('should return an empty array when the collection is not array-like', () => {
    // @ts-expect-error - invalid argument
    expect(dropRight(1, 2)).toEqual([]);
    // @ts-expect-error - invalid argument
    expect(dropRight(true, 2)).toEqual([]);
  });

  it('should support array-like', () => {
    expect(dropRight({ 0: 1, 1: 2, length: 2 }, 1)).toEqual([1]);
    expect(dropRight('123', 2)).toEqual(['1']);
    expect(dropRight(args, 1)).toEqual([1, 2]);
  });

  it('should work as an iteratee for methods like `_.map`', () => {
    expect([[1, 2], [3, 4], [5]].map(dropRight)).toEqual([[1], [3], []]);
  });

  it('should support default itemsCount', () => {
    expect(dropRight([1, 2, 3, 4, 5])).toEqual([1, 2, 3, 4]);
  });

  it('should treat sparse array holes as `undefined`', () => {
    // eslint-disable-next-line no-sparse-arrays
    const array = [1, , 3];
    const result = dropRight(array);

    expect(result).toStrictEqual([1, undefined]);
  });
});
