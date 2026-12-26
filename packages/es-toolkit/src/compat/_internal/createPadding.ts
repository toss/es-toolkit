import { regexMultiByte } from './regexMultiByte.ts';
import { unicodeSize } from './unicodeSize.ts';
import { unicodeToArray } from './unicodeToArray.ts';

export function stringSize(str: string): number {
  return regexMultiByte.test(str) ? unicodeSize(str) : str.length;
}

export function createPadding(length: number, chars: string): string {
  const charsLength = stringSize(chars);

  if (charsLength === 0 || length < 1) {
    return '';
  }

  if (length % charsLength === 0) {
    return chars.repeat(length / charsLength);
  }

  const result = chars.repeat(Math.ceil(length / charsLength));

  return regexMultiByte.test(chars) ? unicodeToArray(result).slice(0, length).join('') : result.slice(0, length);
}
