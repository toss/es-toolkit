import { expect } from 'vitest';
import fs from 'node:fs';
import { traceText } from './traceText.ts';
import type { BuildOutput } from '../builders/types/BuildOutput.ts';

export function expectSourceMap({ file }: BuildOutput) {
  const sourceByMarker = {
    'marker:default-import': 'default-import.js',
    'marker:named-imports': 'named-imports.js',
    'marker:es-toolkit': 'es-toolkit.js',
    'marker:require': 'require.cjs',
    'marker:cjs-dep': 'index.js',
    'marker:esm-dep': 'index.js',
  };
  const code = fs.readFileSync(file, 'utf8');

  for (const [marker, source] of Object.entries(sourceByMarker)) {
    const quote = code.includes(`"${marker}"`) ? '"' : "'";
    const origin = traceText(file, `${quote}${marker}${quote}`);

    expect(origin.source).toBe(source);
    expect(origin.code.startsWith(`'${marker}'`), `${marker}: ${origin.code}`).toBe(true);
  }
}
