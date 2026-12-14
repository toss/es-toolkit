import { words as getWords } from './words.ts';

/**
 * Converts a string to kebab case.
 *
 * Kebab case is the naming convention in which each word is written in lowercase and separated by a dash (-) character.
 *
 * @param str - The string that is to be changed to kebab case.
 * @returns The converted string to kebab case.
 *
 * @example
 * const convertedStr1 = kebabCase('camelCase') // returns 'camel-case'
 * const convertedStr2 = kebabCase('some whitespace') // returns 'some-whitespace'
 * const convertedStr3 = kebabCase('hyphen-text') // returns 'hyphen-text'
 * const convertedStr4 = kebabCase('HTTPRequest') // returns 'http-request'
 */

export function kebabCase(str: string): string {
  const words = getWords(str);
  let result = '';

  for (let i = 0; i < words.length; i++) {
    if (i > 0) {
      result += '-';
    }

    result += words[i].toLowerCase();
  }

  return result;
}
