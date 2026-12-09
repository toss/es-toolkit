import { loadTranslationPair } from '../english.mjs';
import { titleSuffixes } from '../terms.mjs';

export default {
  names: ['translation-title'],
  description: 'The title has the English function name and the translated suffix from docs/.markdownlint/terms.mjs',
  tags: ['translation'],
  parser: 'none',
  function(params, onError) {
    const pair = loadTranslationPair(params);
    if (pair == null) {
      return;
    }
    const english = pair.english.headings[0];
    const translation = pair.translation.headings[0];
    if (english?.level !== 1 || translation?.level !== 1) {
      return;
    }
    const nameLength = english.text.includes(' ') ? english.text.indexOf(' ') : english.text.length;
    const suffix = english.text.slice(nameLength);
    const translatedSuffix = suffix === '' ? '' : titleSuffixes[suffix]?.[pair.lang];
    if (translatedSuffix == null) {
      return;
    }
    const expected = english.text.slice(0, nameLength) + translatedSuffix;
    if (translation.text === expected) {
      return;
    }
    onError({
      lineNumber: translation.lineNumber,
      detail: `Expected title "${expected}"`,
      range: [translation.column, translation.text.length],
      fixInfo: { editColumn: translation.column, deleteCount: translation.text.length, insertText: expected },
    });
  },
};
