import fs from 'node:fs';
import path from 'node:path';
import { locatePage } from '../english.mjs';
import { languages } from '../terms.mjs';

export default {
  names: ['translation-file-parity'],
  description:
    'Every English reference page has a translation in each language, and every translation has an English page',
  tags: ['translation'],
  parser: 'none',
  function(params, onError) {
    const page = locatePage(params);
    if (page == null) {
      return;
    }
    if (page.lang === 'en') {
      for (const lang of languages) {
        if (!fs.existsSync(path.join(page.docsDir, lang, page.pagePath))) {
          onError({ lineNumber: 1, detail: `Missing translation: ${lang}/${page.pagePath}` });
        }
      }
    } else if (!fs.existsSync(path.join(page.docsDir, page.pagePath))) {
      onError({ lineNumber: 1, detail: `No English page at ${page.pagePath}` });
    }
  },
};
