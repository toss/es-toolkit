import { toString } from '../util/toString.ts';

/**
 * Converts the first UTF-16 code unit of string to lower case.
 *
 * @param str - The string that is to be changed
 * @returns The converted string.
 *
 * @example
 * const convertedStr1 = lowerFirst('fred') // returns 'fred'
 * const convertedStr2 = lowerFirst('Fred') // returns 'fred'
 * const convertedStr3 = lowerFirst('FRED') // returns 'fRED'
 */
export function lowerFirst<T extends string = string>(str?: T): Uncapitalize<T> {
  const value = toString(str);
  return (value.charAt(0).toLowerCase() + value.slice(1)) as Uncapitalize<T>;
}
