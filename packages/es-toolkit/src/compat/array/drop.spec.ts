import { describe, expect, it } from 'vitest';
import { drop } from './drop';
import { args } from '../_internal/args';
import { falsey } from '../_internal/falsey';

/**
 * @see https://github.com/lodash/lodash/blob/6a2cc1dfcf7634fea70d1bc5bd22db453df67b42/test/drop.spec.js#L1
 */
describe('drop', () => {
  const array = [1, 2, 3];

  it('should drop the first two elements', () => {
    expect(drop(array, 2)).toEqual([3]);
  });

  it('should treat falsey `n` values, except `undefined`, as `0`', () => {
    const expected = falsey.map(value => (value === undefined ? [2, 3] : array));
    const actual = falsey.map(value => drop(array, value as any));
    expect(actual).toEqual(expected);
  });

  it('should return all elements when `n` < `1`', () => {
    [0, -1, -Infinity].forEach(n => {
      expect(drop(array, n)).toEqual(array);
    });
  });

  it('should return an empty array when `n` >= `length`', () => {
    [3, 4, 2 ** 32, Infinity].forEach(n => {
      expect(drop(array, n)).toEqual([]);
    });
  });

  it('should coerce `n` to an integer', () => {
    expect(drop(array, 1.6)).toEqual([2, 3]);
  });

  it('should return an empty array when the collection is null or undefined', () => {
    expect(drop(null, 2)).toEqual([]);
  });

  it('should return an empty array when the collection is not array-like', () => {
    // @ts-expect-error - invalid argument
    expect(drop(1, 2)).toEqual([]);
    // @ts-expect-error - invalid argument
    expect(drop(true, 2)).toEqual([]);
  });

  it('should support array-like', () => {
    expect(drop({ 0: 1, 1: 2, length: 2 }, 1)).toEqual([2]);
    expect(drop('123', 2)).toEqual(['3']);
    expect(drop(args, 1)).toEqual([2, 3]);
  });

  it('should work as an iteratee for methods like `_.map`', () => {
    expect([[1, 2], [3, 4], [5]].map(drop)).toEqual([[2], [4], []]);
  });

  it('should use default count of 1 when count is undefined', () => {
    expect(drop([1, 2, 3])).toEqual([2, 3]);
    expect(drop([1, 2, 3], undefined)).toEqual([2, 3]);
  });

  it('should treat sparse array holes as `undefined`', () => {
    // eslint-disable-next-line no-sparse-arrays
    const array = [1, , 3];
    const result = drop(array);

    expect(result).toStrictEqual([undefined, 3]);
  });
});
