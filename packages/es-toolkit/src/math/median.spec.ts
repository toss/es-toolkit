import { describe, expect, it } from 'vitest';
import { median } from './median';

describe('median', () => {
  it('returns the median for an odd number of elements', () => {
    expect(median([1, 2, 3, 4, 5])).toEqual(3);
  });

  it('returns the average of two middle elements for an even number of elements', () => {
    expect(median([1, 2, 3, 4])).toEqual(2.5);
  });

  it('returns the correct median for unsorted arrays', () => {
    expect(median([5, 2, 1, 4, 3])).toEqual(3);
  });

  it('returns NaN for empty arrays', () => {
    expect(median([])).toEqual(NaN);
  });

  it('returns the single element for arrays with one element', () => {
    expect(median([42])).toEqual(42);
  });

  it('returns NaN when the array contains NaN', () => {
    expect(median([NaN, 1, 2, 3])).toBeNaN();
    expect(median([1, 2, NaN, 3])).toBeNaN();
    expect(median([1, 2, 3, NaN])).toBeNaN();
    expect(median([NaN, 1, 2])).toBeNaN();
    expect(median([1, NaN, 2])).toBeNaN();
    expect(median([1, 2, NaN])).toBeNaN();
  });

  it('returns NaN when every value is NaN', () => {
    expect(median([NaN])).toBeNaN();
    expect(median([NaN, NaN, NaN])).toBeNaN();
  });

  it('returns NaN when the array contains both NaN and -Infinity', () => {
    expect(median([-Infinity, NaN, 1])).toBeNaN();
    expect(median([1, -Infinity, NaN])).toBeNaN();
  });

  it('sorts Infinity and -Infinity like other numbers', () => {
    expect(median([Infinity, 1, -Infinity])).toBe(1);
    expect(median([Infinity, 2, -Infinity, 1])).toBe(1.5);
    expect(median([Infinity, 1, Infinity])).toBe(Infinity);
    expect(median([-Infinity, 1, -Infinity])).toBe(-Infinity);
  });

  it('does not mutate the input array', () => {
    const nums = [5, NaN, 4, 2, 3];
    median(nums);
    expect(nums).toEqual([5, NaN, 4, 2, 3]);

    const numsWithoutNaN = [5, 1, 4, 2, 3];
    median(numsWithoutNaN);
    expect(numsWithoutNaN).toEqual([5, 1, 4, 2, 3]);
  });
});
