import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const defaultDocsDir = fileURLToPath(new URL('..', import.meta.url));
const pagePattern = /^(?:(ko|ja|zh_hans)\/)?((?:compat\/|fp\/)?reference\/.+\.md)$/;
const englishCache = new Map();

export function locatePage(params) {
  const docsDir = params.config?.docsDir ?? defaultDocsDir;
  const relativePath = path.relative(docsDir, path.resolve(params.name)).split(path.sep).join('/');
  const match = pagePattern.exec(relativePath);
  if (match == null) {
    return null;
  }
  return { docsDir, lang: match[1] ?? 'en', pagePath: match[2] };
}

export function loadTranslationPair(params) {
  const page = locatePage(params);
  if (page == null || page.lang === 'en') {
    return null;
  }
  const english = readEnglish(path.join(page.docsDir, page.pagePath));
  if (english == null) {
    return null;
  }
  return { lang: page.lang, english, translation: parseMarkdown(params.lines) };
}

function readEnglish(file) {
  let mtimeMs;
  try {
    mtimeMs = fs.statSync(file).mtimeMs;
  } catch {
    return null;
  }
  const cached = englishCache.get(file);
  if (cached?.mtimeMs === mtimeMs) {
    return cached.page;
  }
  const content = fs.readFileSync(file, 'utf8');
  const lines = (content.charCodeAt(0) === 0xfeff ? content.slice(1) : content).split(/\r\n|\r|\n/);
  if (lines[0] === '---') {
    lines.splice(0, lines.indexOf('---', 1) + 1);
  }
  const page = parseMarkdown(lines);
  englishCache.set(file, { mtimeMs, page });
  return page;
}

export function parseMarkdown(lines) {
  const headings = [];
  const codeBlocks = [];
  let section = null;
  let codeBlock = null;

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const lineNumber = index + 1;

    if (codeBlock != null) {
      const close = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line);
      if (close != null && close[1][0] === codeBlock.fence[0] && close[1].length >= codeBlock.fence.length) {
        codeBlocks.push(codeBlock);
        codeBlock = null;
      } else {
        codeBlock.code.push(line);
      }
      continue;
    }

    const open = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (open != null) {
      codeBlock = { fence: open[1], info: open[2].trim(), lineNumber, code: [] };
      continue;
    }

    const heading = /^( {0,3}(#{1,6})[ \t]+)(.*?)[ \t]*$/.exec(line);
    if (heading != null) {
      section = {
        level: heading[2].length,
        text: heading[3],
        lineNumber,
        column: heading[1].length + 1,
        body: [],
      };
      headings.push(section);
      continue;
    }

    section?.body.push({ text: line, lineNumber });
  }

  if (codeBlock != null) {
    codeBlocks.push(codeBlock);
  }

  return { lineCount: lines.length, headings, codeBlocks };
}

export function pairHeadings(english, translation) {
  const pairs = [];
  for (let index = 0; index < english.headings.length && index < translation.headings.length; index++) {
    if (english.headings[index].level !== translation.headings[index].level) {
      break;
    }
    pairs.push([english.headings[index], translation.headings[index]]);
  }
  return pairs;
}

export function formatHeading(heading) {
  return `${'#'.repeat(heading.level)} ${heading.text}`;
}
