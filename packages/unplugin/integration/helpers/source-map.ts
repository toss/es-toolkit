import fs from 'node:fs';
import path from 'node:path';
import { originalPositionFor, TraceMap } from '@jridgewell/trace-mapping';

/**
 * Finds where the text of a bundle comes from, with the source map next to the bundle.
 *
 * @param file - The bundle.
 * @param text - Text that is in the bundle once.
 * @returns The name of the original file, and the original code from the mapped position to the end of the line.
 */
export function traceText(file: string, text: string): { source: string; code: string } {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  const line = lines.findIndex(line => line.includes(text));
  const map = new TraceMap(fs.readFileSync(`${file}.map`, 'utf8'));
  const position = originalPositionFor(map, { line: line + 1, column: lines[line].indexOf(text) });

  if (position.source == null) {
    throw new Error(`${text} has no original position`);
  }

  const content = map.sourcesContent![map.resolvedSources.indexOf(position.source)]!;

  return {
    source: path.posix.basename(position.source),
    code: content.split('\n')[position.line - 1].slice(position.column),
  };
}
