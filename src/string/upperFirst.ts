/**
 * Converts the first Unicode code point of string to upper case.
 *
 * @param str - The string that is to be changed
 * @returns The converted string.
 *
 * @example
 * const convertedStr1 = upperFirst('fred') // returns 'Fred'
 * const convertedStr2 = upperFirst('Fred') // returns 'Fred'
 * const convertedStr3 = upperFirst('FRED') // returns 'FRED'
 */
export function upperFirst(str: string): string {
  const size = (str.codePointAt(0) ?? 0) > 0xffff ? 2 : 1;
  return str.slice(0, size).toUpperCase() + str.slice(size);
}
