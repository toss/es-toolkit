import { loadTranslationPair } from '../english.mjs';

export default {
  names: ['translation-code-blocks'],
  description: 'Code blocks match the English page except for comments, string contents, and whitespace',
  tags: ['translation'],
  parser: 'none',
  function(params, onError) {
    const pair = loadTranslationPair(params);
    if (pair == null) {
      return;
    }
    const english = pair.english.codeBlocks;
    const translation = pair.translation.codeBlocks;

    for (let index = 0; index < Math.max(english.length, translation.length); index++) {
      const expected = english[index];
      const actual = translation[index];

      if (actual == null) {
        onError({
          lineNumber: translation[index - 1]?.lineNumber ?? 1,
          detail: `Missing code block (English line ${expected.lineNumber})`,
        });
        return;
      }
      if (expected == null) {
        onError({ lineNumber: actual.lineNumber, detail: 'Code block not in the English page' });
        return;
      }
      if (expected.info !== actual.info) {
        onError({
          lineNumber: actual.lineNumber,
          detail: `Expected info string "${expected.info}" (English line ${expected.lineNumber})`,
        });
      } else if (stripCode(expected.code.join('\n')) !== stripCode(actual.code.join('\n'))) {
        onError({
          lineNumber: actual.lineNumber,
          detail: `Code differs from English line ${expected.lineNumber} outside comments and strings`,
        });
      }
    }
  },
};

function stripCode(source) {
  let result = '';
  let index = 0;

  while (index < source.length) {
    const char = source[index];

    if (source.startsWith('//', index)) {
      const end = source.indexOf('\n', index);
      index = end === -1 ? source.length : end;
    } else if (source.startsWith('/*', index)) {
      const end = source.indexOf('*/', index + 2);
      index = end === -1 ? source.length : end + 2;
    } else if (char === "'" || char === '"' || char === '`') {
      index = skipString(source, index);
      result += 'S';
    } else if (char === '/' && (result === '' || /[(,=:[!&|?{};]$|\breturn$/.test(result))) {
      const end = findRegExpEnd(source, index);
      result += source.slice(index, end);
      index = end;
    } else {
      if (!/\s/.test(char)) {
        result += char;
      }
      index++;
    }
  }

  return result;
}

function skipString(source, start) {
  const quote = source[start];
  let index = start + 1;
  while (index < source.length && source[index] !== quote) {
    if (source[index] === '\\') {
      index++;
    } else if (source[index] === '\n' && quote !== '`') {
      return index;
    }
    index++;
  }
  return index + 1;
}

function findRegExpEnd(source, start) {
  let inClass = false;
  let index = start + 1;
  while (index < source.length && source[index] !== '\n') {
    const char = source[index];
    if (char === '\\') {
      index++;
    } else if (char === '[') {
      inClass = true;
    } else if (char === ']') {
      inClass = false;
    } else if (char === '/' && !inClass) {
      index++;
      while (/[a-z]/i.test(source[index] ?? '')) {
        index++;
      }
      return index;
    }
    index++;
  }
  return start + 1;
}
