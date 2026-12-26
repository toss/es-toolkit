/**
 * Calculates the median of an array of numbers.
 *
 * The median is the middle value of a sorted array.
 * If the array has an odd number of elements, the median is the middle value.
 * If the array has an even number of elements, it returns the average of the two middle values.
 *
 * If the array is empty or contains `NaN`, this function returns `NaN`.
 * `Infinity` and `-Infinity` are sorted like any other number.
 *
 * @param nums - An array of numbers to calculate the median.
 * @returns The median of all the numbers in the array, or `NaN` if the array is empty or contains `NaN`.
 *
 * @example
 * const arrayWithOddNumberOfElements = [1, 2, 3, 4, 5];
 * const result = median(arrayWithOddNumberOfElements);
 * // result will be 3
 *
 * @example
 * const arrayWithEvenNumberOfElements = [1, 2, 3, 4];
 * const result = median(arrayWithEvenNumberOfElements);
 * // result will be 2.5
 *
 * @example
 * const arrayWithNaN = [1, NaN, 3];
 * const result = median(arrayWithNaN);
 * // result will be NaN
 */
export function median(nums: readonly number[]): number {
  if (nums.length === 0) {
    return NaN;
  }

  const sorted = new Array<number>(nums.length);

  for (let i = 0; i < nums.length; i++) {
    const value = nums[i];

    if (Number.isNaN(value)) {
      return NaN;
    }

    sorted[i] = value;
  }

  sorted.sort((a, b) => a - b);

  const middleIndex = Math.floor(sorted.length / 2);

  if (sorted.length % 2 === 0) {
    return (sorted[middleIndex - 1] + sorted[middleIndex]) / 2;
  } else {
    return sorted[middleIndex];
  }
}
