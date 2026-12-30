import { describe, expect, it } from 'vitest';
import { chunk } from './chunk.ts';
import { args } from '../_internal/args.ts';

/**
 * @see https://github.com/lodash/lodash/blob/6a2cc1dfcf7634fea70d1bc5bd22db453df67b42/test/chunk.spec.js#L1
 */
describe('chunk', () => {
  const array = [0, 1, 2, 3, 4, 5];

  it('should return chunked arrays', () => {
    const actual = chunk(array, 3);
    expect(actual).toEqual([
      [0, 1, 2],
      [3, 4, 5],
    ]);
  });

  it('should return the last chunk as remaining elements', () => {
    const actual = chunk(array, 4);
    expect(actual).toEqual([
      [0, 1, 2, 3],
      [4, 5],
    ]);
  });

  it('has default size of 1', () => {
    const actual = chunk(array);
    expect(actual).toEqual([[0], [1], [2], [3], [4], [5]]);
  });

  it('should ensure the minimum `size` is `0`', () => {
    expect(chunk([1, 2, 3], -1)).toEqual([]);
    expect(chunk([1, 2, 3], -2)).toEqual([]);
    expect(chunk([1, 2, 3], -Infinity)).toEqual([]);
  });

  it('should coerce `size` to an integer', () => {
    expect(chunk(array, array.length / 4)).toEqual([[0], [1], [2], [3], [4], [5]]);
  });

  /** We intentionally do not support cases like chunk([1, 2, 3], false) */

  it('should return an empty array when the collection is null or undefined', () => {
    expect(chunk(null, 2)).toEqual([]);
  });

  it('should return an empty array when the collection is not array-like', () => {
    // @ts-expect-error - invalid argument
    expect(chunk(1, 2)).toEqual([]);
    // @ts-expect-error - invalid argument
    expect(chunk(true, 2)).toEqual([]);
  });

  it('should support array-like', () => {
    expect(chunk({ 0: 1, 1: 2, 2: 3, length: 3 }, 2)).toEqual([[1, 2], [3]]);
    expect(chunk('123', 2)).toEqual([['1', '2'], ['3']]);
    expect(chunk(args, 2)).toEqual([[1, 2], [3]]);
  });

  it('should return an empty array when the size is NaN', () => {
    expect(chunk([1, 2, 3], NaN)).toEqual([]);
  });

  it('should return an full elements array when the size is Infinity', () => {
    expect(chunk([1, 2, 3], Infinity)).toEqual([[1, 2, 3]]);
  });

  it('should return an empty array for an empty collection when the size is Infinity', () => {
    expect(chunk([], Infinity)).toEqual([]);
    expect(chunk({ length: 0 }, Infinity)).toEqual([]);
  });

  it('should treat sparse array holes as `undefined`', () => {
    // eslint-disable-next-line no-sparse-arrays
    const array = [1, , 3];
    const result = chunk(array);

    expect(result).toStrictEqual([[1], [undefined], [3]]);
  });
});
