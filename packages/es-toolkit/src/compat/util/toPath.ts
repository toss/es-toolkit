import { toString } from './toString.ts';
import { toKey } from '../_internal/toKey.ts';

/**
 * Converts a deep key string into an array of path segments.
 *
 * This function takes a string representing a deep key (e.g., 'a.b.c' or 'a[b][c]') and breaks it down into an array of strings, each representing a segment of the path.
 *
 * @param deepKey - The deep key string to convert.
 * @returns An array of strings, each representing a segment of the path.
 *
 * Examples:
 *
 * toPath('a.b.c') // Returns ['a', 'b', 'c']
 * toPath('a[b][c]') // Returns ['a', 'b', 'c']
 * toPath('.a.b.c') // Returns ['', 'a', 'b', 'c']
 * toPath('a["b.c"].d') // Returns ['a', 'b.c', 'd']
 * toPath('') // Returns []
 * toPath('.a[b].c.d[e]["f.g"].h') // Returns ['', 'a', 'b', 'c', 'd', 'e', 'f.g', 'h']
 */
export function toPath(deepKey: any): string[] {
  if (Array.isArray(deepKey)) {
    // @types/lodash defines this as string[], but lodash itself returns (string | symbol)[]
    return deepKey.map(toKey) as string[];
  }
  if (typeof deepKey === 'symbol') {
    // @types/lodash defines this as string[], but lodash itself returns [symbol]
    return [deepKey as unknown as string];
  }
  deepKey = toString(deepKey);
  const result: string[] = [];
  const length = deepKey.length;

  // A leading dot starts with an empty segment (e.g. '.a' -> ['', 'a']). The dot itself is
  // still handled by the loop below, so '..a' -> ['', '', 'a'].
  if (deepKey.charCodeAt(0) === 46 /* . */) {
    result.push('');
  }

  // This loop matches segments the same way as lodash's `rePropName` regular expression:
  //
  // 1. A run of characters other than '.', '[' and ']' is a segment.
  // 2. A bracket holding a number ('[0]', '[-1.5]') or a quoted string ('["a.b"]') is a segment.
  // 3. A '.' or '[]' that is followed by another '.', '[]' or the end separates an empty segment.
  //
  // Any other character, such as an unmatched bracket or quote, is skipped.
  let index = 0;

  while (index < length) {
    const char = deepKey[index];

    if (char === '[') {
      const end = readBracketSegment(deepKey, index, result);

      if (end !== -1) {
        index = end;
        continue;
      }

      if (deepKey[index + 1] === ']' && isEmptySegmentEnd(deepKey, index + 2)) {
        result.push('');
      }

      index++;
      continue;
    }

    if (char === '.') {
      if (isEmptySegmentEnd(deepKey, index + 1)) {
        result.push('');
      }

      index++;
      continue;
    }

    if (char === ']') {
      index++;
      continue;
    }

    let end = index + 1;

    while (end < length && !isSeparator(deepKey[end])) {
      end++;
    }

    result.push(deepKey.slice(index, end));
    index = end;
  }

  return result;
}

function isSeparator(char: string): boolean {
  return char === '.' || char === '[' || char === ']';
}

/**
 * Checks whether a '.' or '[]' that ends right before `index` separates an empty segment,
 * which is the case when it is followed by another '.', '[]' or the end of the path.
 */
function isEmptySegmentEnd(path: string, index: number): boolean {
  if (index >= path.length) {
    return true;
  }

  const char = path[index];

  return char === '.' || (char === '[' && path[index + 1] === ']');
}

function isDigit(charCode: number): boolean {
  return charCode >= 48 /* 0 */ && charCode <= 57; /* 9 */
}

function isLineTerminator(char: string): boolean {
  return char === '\n' || char === '\r' || char === '\u2028' || char === '\u2029';
}

/**
 * Reads a bracket segment holding a number ('[0]', '[-1.5]') or a quoted string ('["a"]', "['a']")
 * that starts at `start`, and pushes its key to `result`.
 *
 * @returns The index right after the closing bracket, or -1 if there is no such segment at `start`.
 */
function readBracketSegment(path: string, start: number, result: string[]): number {
  const length = path.length;
  const quote = path[start + 1];
  let index = start + 1;

  if (quote === '"' || quote === "'") {
    let key = '';
    index++;

    while (index < length) {
      const char = path[index];

      if (char === quote) {
        if (path[index + 1] !== ']') {
          return -1;
        }

        result.push(key);
        return index + 2;
      }

      if (char === '\\') {
        const escaped = path[index + 1];

        if (escaped === undefined || isLineTerminator(escaped)) {
          return -1;
        }

        key += escaped;
        index += 2;
        continue;
      }

      key += char;
      index++;
    }

    return -1;
  }

  if (path[index] === '-') {
    index++;
  }

  const integerStart = index;

  while (isDigit(path.charCodeAt(index))) {
    index++;
  }

  if (index === integerStart) {
    return -1;
  }

  if (path[index] === '.') {
    index++;
    const fractionStart = index;

    while (isDigit(path.charCodeAt(index))) {
      index++;
    }

    if (index === fractionStart) {
      return -1;
    }
  }

  if (path[index] !== ']') {
    return -1;
  }

  result.push(path.slice(start + 1, index));
  return index + 1;
}
