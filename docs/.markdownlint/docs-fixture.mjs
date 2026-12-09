import { applyFixes } from 'markdownlint-cli2/markdownlint';
import { lint } from 'markdownlint-cli2/markdownlint/promise';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import rules from './rules/index.mjs';

export async function createDocsFixture(pages) {
  const docsDir = await fs.mkdtemp(path.join(os.tmpdir(), 'es-toolkit-docs-'));
  for (const [page, content] of Object.entries(pages)) {
    await fs.mkdir(path.dirname(path.join(docsDir, page)), { recursive: true });
    await fs.writeFile(path.join(docsDir, page), content);
  }

  async function lintPage(page, ruleName) {
    const file = path.join(docsDir, page);
    const content = await fs.readFile(file, 'utf8');
    const results = await lint({
      strings: { [file]: content },
      customRules: rules,
      config: { default: false, [ruleName]: { docsDir } },
    });
    return { content, errors: results[file] };
  }

  return {
    async lint(page, ruleName) {
      const { errors } = await lintPage(page, ruleName);
      return errors.map(error => `${error.lineNumber}: ${error.errorDetail}${error.fixInfo ? ' (fixable)' : ''}`);
    },
    async fix(page, ruleName) {
      const { content, errors } = await lintPage(page, ruleName);
      return applyFixes(content, errors);
    },
    async [Symbol.asyncDispose]() {
      await fs.rm(docsDir, { recursive: true, force: true });
    },
  };
}
