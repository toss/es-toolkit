import { loadTranslationPair, pairHeadings } from '../english.mjs';
import { headingTerms } from '../terms.mjs';

export default {
  names: ['translation-heading-terms'],
  description: 'Headings use the translation from docs/.markdownlint/terms.mjs',
  tags: ['translation'],
  parser: 'none',
  function(params, onError) {
    const pair = loadTranslationPair(params);
    if (pair == null) {
      return;
    }
    for (const [english, translation] of pairHeadings(pair.english, pair.translation)) {
      const expected = headingTerms[english.text]?.[pair.lang];
      if (expected == null || translation.text === expected) {
        continue;
      }
      onError({
        lineNumber: translation.lineNumber,
        detail: `Expected "${expected}" for "${english.text}"`,
        range: [translation.column, translation.text.length],
        fixInfo: { editColumn: translation.column, deleteCount: translation.text.length, insertText: expected },
      });
    }
  },
};
