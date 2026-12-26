import { median } from './median.ts';

/**
 * Calculates the median of an array of elements when applying
 * the `getValue` function to each element.
 *
 * The median is the middle value of a sorted array.
 * If the array has an odd number of elements, the median is the middle value.
 * If the array has an even number of elements, it returns the average of the two middle values.
 *
 * If the array is empty, or `getValue` returns `NaN` for any element, this function returns `NaN`.
 * For example, `x => Number(x.a)` returns `NaN` for an element without an `a` property.
 *
 * @template T - The type of elements in the array.
 * @param items An array to calculate the median.
 * @param getValue A function that selects a numeric value from each element.
 * @returns The median of all the numbers as determined by the `getValue` function,
 * or `NaN` if the array is empty or `getValue` returns `NaN` for any element.
 *
 * @example
 * medianBy([{ a: 1 }, { a: 2 }, { a: 3 }, { a: 4 }, { a: 5 }], x => x.a); // Returns: 3
 * medianBy([{ a: 1 }, { a: 2 }, { a: 3 }, { a: 4 }], x => x.a); // Returns: 2.5
 * medianBy([], x => x.a); // Returns: NaN
 * medianBy([{ a: 1 }, { a: NaN }, { a: 3 }], x => x.a); // Returns: NaN
 */
export function medianBy<T>(items: readonly T[], getValue: (element: T) => number): number {
  const nums = items.map(x => getValue(x));

  return median(nums);
}
