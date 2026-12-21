/**
 * Converts the first Unicode code point of string to lower case.
 *
 * @param str - The string that is to be changed
 * @returns The converted string.
 *
 * @example
 * const convertedStr1 = lowerFirst('fred') // returns 'fred'
 * const convertedStr2 = lowerFirst('Fred') // returns 'fred'
 * const convertedStr3 = lowerFirst('FRED') // returns 'fRED'
 */
export function lowerFirst(str: string): string {
  const size = (str.codePointAt(0) ?? 0) > 0xffff ? 2 : 1;
  return str.slice(0, size).toLowerCase() + str.slice(size);
}
