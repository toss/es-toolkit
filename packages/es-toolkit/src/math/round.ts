/**
 * Rounds a number to a specified precision.
 *
 * This function takes a number and an optional precision value, and returns the number rounded
 * to the specified number of decimal places.
 *
 * @param value - The number to round.
 * @param [precision=0] - The number of decimal places to round to. Defaults to 0.
 * @returns The rounded number.
 * @throws {Error} Throws an error if `Precision` is not integer.
 *
 * @example
 * const result1 = round(1.2345); // result1 will be 1
 * const result2 = round(1.2345, 2); // result2 will be 1.23
 * const result3 = round(1.2345, 3); // result3 will be 1.235
 * const result4 = round(1.005, 2); // result4 will be 1.01
 * const result5 = round(1.2345, 3.1); // This will throw an error
 */
export function round(value: number, precision = 0): number {
  if (!Number.isInteger(precision)) {
    throw new Error('Precision must be an integer.');
  }
  // `10 ** precision` underflows to 0 below -323, and `0 / 0` would be `NaN`. Even the smallest
  // double scales every finite value below 0.5, so they still round to zero.
  const multiplier = Math.max(Math.pow(10, precision), Number.MIN_VALUE);
  const scaled = value * multiplier;

  if (precision <= 0) {
    return Math.round(scaled) / multiplier;
  }

  // Doubles at or above 2^52 have no fractional part left to round. The comparison is negated so
  // that `0 * Infinity`, which is `NaN` when `10 ** precision` overflows, also returns `value`.
  if (!(Math.abs(scaled) < 2 ** 52)) {
    return value;
  }

  let rounded = Math.round(scaled);

  // `value * multiplier` can land on the wrong side of a `.5` boundary, while dividing the boundary
  // by `multiplier` is correctly rounded, so compare `value` against the boundary itself.
  if ((rounded + 0.5) / multiplier <= value) {
    rounded += 1;
  } else if ((rounded - 0.5) / multiplier > value) {
    rounded -= 1;
  }

  return rounded / multiplier;
}
