/**
 * Rounds a number to a specified precision.
 *
 * This function takes a number and an optional precision value, and returns the number rounded
 * to the specified number of decimal places.
 *
 * The number is rounded as the decimal it is written as, so `round(1.005, 2)` is `1.01` even though
 * `1.005` is stored as `1.00499999999999989…`. This holds for numbers with up to 15 significant digits.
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
  const multiplier = Math.pow(10, precision);
  const scaled = value * multiplier;

  if (precision <= 0) {
    return Math.round(scaled) / multiplier;
  }

  // Doubles at or above 2^52 have no fractional part left to round.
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
