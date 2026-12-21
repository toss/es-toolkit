import { toString } from '../util/toString.ts';

/**
 * Converts the first UTF-16 code unit of string to upper case.
 *
 * @param str - The string that is to be changed
 * @returns The converted string.
 *
 * @example
 * const convertedStr1 = upperFirst('fred') // returns 'Fred'
 * const convertedStr2 = upperFirst('Fred') // returns 'Fred'
 * const convertedStr3 = upperFirst('FRED') // returns 'FRED'
 */
export function upperFirst<T extends string = string>(str?: T): Capitalize<T> {
  const value = toString(str);
  return (value.charAt(0).toUpperCase() + value.slice(1)) as Capitalize<T>;
}
