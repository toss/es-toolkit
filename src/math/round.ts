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
 * const result4 = round(1.2345, 3.1); // This will throw an error
 */
export function round(value: number, precision = 0): number {
  if (!Number.isInteger(precision)) {
    throw new Error('Precision must be an integer.');
  }
  if (precision === 0 || !Number.isFinite(value)) {
    return Math.round(value);
  }
  const isNegativeZero = Object.is(value, -0);
  const [magnitude, exponent = 0] = (isNegativeZero ? '-0' : value.toString()).split('e');
  let adjusted: string | number = Math.round(Number(`${magnitude}e${Number(exponent) + precision}`));
  if (!Number.isFinite(adjusted)) {
    return value;
  }
  if (Object.is(adjusted, -0)) {
    adjusted = '-0';
  }
  const [newMagnitude, newExponent = 0] = adjusted.toString().split('e');
  return Number(`${newMagnitude}e${Number(newExponent) - precision}`);
}
