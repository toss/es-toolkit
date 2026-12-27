import { parseSync } from 'oxc-parser';
import { toFilePath } from './toFilePath.ts';
import type { AstNode } from '../types/AstNode.ts';
import type { Module } from '../types/Module.ts';

export function parseModule({ id, code }: Module) {
  const file = toFilePath(id);

  for (const lang of getLanguages(file)) {
    // Only the `commonjs` source type accepts `return` at the top level.
    for (const sourceType of ['unambiguous', 'commonjs'] as const) {
      const { program, errors } = parseSync(file, code, { lang, sourceType, preserveParens: false });

      if (errors.length === 0) {
        return { program: program as unknown as AstNode, isTypeScript: lang !== 'jsx' };
      }
    }
  }

  return null;
}

function getLanguages(file: string): Array<'jsx' | 'ts' | 'tsx'> {
  if (/\.[cm]?jsx?$/.test(file)) {
    return ['jsx'];
  }

  if (/\.[cm]?ts$/.test(file)) {
    return ['ts'];
  }

  if (file.endsWith('.tsx')) {
    return ['tsx'];
  }

  return ['jsx', 'tsx', 'ts'];
}
