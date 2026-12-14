import { formatHeading, loadTranslationPair } from '../english.mjs';

export default {
  names: ['translation-heading-structure'],
  description:
    'Headings have the same count, order, and levels as the English page, and signature headings match it exactly',
  tags: ['translation'],
  parser: 'none',
  function(params, onError) {
    const pair = loadTranslationPair(params);
    if (pair == null) {
      return;
    }
    const english = pair.english.headings;
    const translation = pair.translation.headings;

    for (let index = 0; index < Math.max(english.length, translation.length); index++) {
      const expected = english[index];
      const actual = translation[index];

      if (actual == null) {
        onError({
          lineNumber: translation[index - 1]?.lineNumber ?? 1,
          detail: `Missing heading "${formatHeading(expected)}" (English line ${expected.lineNumber})`,
        });
        return;
      }
      if (expected == null) {
        onError({ lineNumber: actual.lineNumber, detail: 'Heading not in the English page' });
        return;
      }
      if (expected.level !== actual.level) {
        onError({
          lineNumber: actual.lineNumber,
          detail: `Expected level ${expected.level} like "${formatHeading(expected)}" (English line ${expected.lineNumber}), found level ${actual.level}`,
        });
        return;
      }
      if (expected.level > 1 && expected.text.startsWith('`') && expected.text !== actual.text) {
        onError({
          lineNumber: actual.lineNumber,
          detail: `Signature heading must match English: ${expected.text}`,
          range: [actual.column, actual.text.length],
        });
      }
    }
  },
};
