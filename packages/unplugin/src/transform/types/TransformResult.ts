import type { SourceMap } from 'magic-string';

export interface TransformResult {
  output: { code: string; map: SourceMap } | null;
  keptLodash: string[];
  usesCompatObject: boolean;
}
