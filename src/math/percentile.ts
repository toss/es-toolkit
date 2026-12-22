/**
 * Calculates the value at the given percentile of an array of numbers.
 *
 * Sorts the array in ascending order and returns the element at the nearest rank.
 * See {@link https://en.wikipedia.org/wiki/Percentile#The_nearest-rank_method | Nearest rank method}.
 *
 * Returns `NaN` if the array is empty or contains `NaN`.
 * `Infinity` and `-Infinity` are sorted like any other number.
 *
 * @param arr - An array of numbers to calculate the percentile.
 * @param percentile - The percentile to compute, in the range `[0, 100]`.
 * @returns The value at the given percentile, or `NaN` if the array is empty or contains `NaN`.
 * @throws {Error} Throws an error if `percentile` is not a number, less than `0`, or greater than `100`.
 *
 * @example
 * percentile([1, 2, 3, 4, 5], 50);
 * // Returns 3
 *
 * @example
 * percentile([1, 2, 3, 4, 5], 75);
 * // Returns 4
 *
 * @example
 * percentile([5, 1, 4, 2, 3], 0);
 * // Returns 1
 *
 * @example
 * percentile([1, NaN, 3], 50);
 * // Returns NaN
 */
export function percentile(arr: readonly number[], percentile: number): number {
  if (Number.isNaN(Number(percentile))) {
    throw new Error(`Expected percentile to be a number but got "${percentile}".`);
  }

  if (percentile < 0) {
    throw new Error(`Expected percentile to be >= 0 but got "${percentile}".`);
  }

  if (percentile > 100) {
    throw new Error(`Expected percentile to be <= 100 but got "${percentile}".`);
  }

  if (arr.length === 0) {
    return NaN;
  }

  const sorted = new Array<number>(arr.length);

  for (let i = 0; i < arr.length; i++) {
    const value = arr[i];

    if (Number.isNaN(value)) {
      return NaN;
    }

    sorted[i] = value;
  }

  sorted.sort((a, b) => a - b);

  // Nearest rank method: https://en.wikipedia.org/wiki/Percentile#The_nearest-rank_method
  if (percentile === 0) {
    return sorted[0];
  }

  const index = Math.ceil(sorted.length * (percentile / 100)) - 1;
  return sorted[index];
}
