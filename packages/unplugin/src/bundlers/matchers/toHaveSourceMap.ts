import fs from 'node:fs';
import type { BuildOutput } from '../builders/types/BuildOutput.ts';
import { traceText } from '../utils/traceText.ts';

export function toHaveSourceMap({ file }: BuildOutput) {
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

    if (origin.source !== source || !origin.code.startsWith(`'${marker}'`)) {
      return {
        pass: false,
        message: () => `expected '${marker}' to come from ${source}, but got ${origin.source}: ${origin.code}`,
      };
    }
  }

  return { pass: true, message: () => `expected ${file} not to map to its sources` };
}
