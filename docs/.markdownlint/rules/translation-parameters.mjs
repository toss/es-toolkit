import { loadTranslationPair, pairHeadings } from '../english.mjs';
import { optionalTerms } from '../terms.mjs';

const sections = new Set(['Parameters', 'Returns', 'Throws']);
const entryPattern = /^[ \t]*(?:[-*+][ \t]|[(（]`)/;
const headPattern =
  /^[ \t]*(?:[-*+][ \t]+)?(?:`(?<name>[^`]+)`[ \t]*)?(?:[(（][ \t]*`(?<type>.*?)`[ \t]*(?:[,，、][ \t]*(?<modifier>[^)）]*?)[ \t]*)?[)）][ \t]*)?[:：][ \t]*/d;

export default {
  names: ['translation-parameters'],
  description:
    'Items in Parameters, Returns, and Throws have the same name, type, and indentation as English, with "optional" from docs/.markdownlint/terms.mjs',
  tags: ['translation'],
  parser: 'none',
  function(params, onError) {
    const pair = loadTranslationPair(params);
    if (pair == null) {
      return;
    }

    for (const [englishHeading, translationHeading] of pairHeadings(pair.english, pair.translation)) {
      if (!sections.has(englishHeading.text)) {
        continue;
      }
      const englishEntries = englishHeading.body.filter(line => entryPattern.test(line.text));
      const translationEntries = translationHeading.body.filter(line => entryPattern.test(line.text));

      if (englishEntries.length !== translationEntries.length) {
        onError({
          lineNumber: translationHeading.lineNumber,
          detail: `Expected ${englishEntries.length} items like English line ${englishHeading.lineNumber}, found ${translationEntries.length}`,
        });
        continue;
      }

      for (let index = 0; index < englishEntries.length; index++) {
        const expected = expectedHead(englishEntries[index].text, pair.lang);
        if (expected == null) {
          continue;
        }
        const entry = translationEntries[index];
        const actual = headPattern.exec(entry.text);

        if (actual == null || (actual.groups.name == null && actual.groups.type == null)) {
          onError({ lineNumber: entry.lineNumber, detail: `Expected the item to start with "${expected.trimEnd()}"` });
        } else if (actual[0] !== expected) {
          onError({
            lineNumber: entry.lineNumber,
            detail: `Expected "${expected.trimEnd()}" like English line ${englishEntries[index].lineNumber}`,
            range: [1, actual[0].length],
            fixInfo: { editColumn: 1, deleteCount: actual[0].length, insertText: expected },
          });
        }
      }
    }
  },
};

function expectedHead(line, lang) {
  const match = headPattern.exec(line);
  if (match == null || (match.groups.name == null && match.groups.type == null)) {
    return null;
  }
  const { modifier } = match.groups;
  if (modifier == null) {
    return match[0];
  }
  const translated = optionalTerms[modifier]?.[lang];
  if (translated == null) {
    return null;
  }
  const [start, end] = match.indices.groups.modifier;
  return match[0].slice(0, start) + translated + match[0].slice(end);
}
