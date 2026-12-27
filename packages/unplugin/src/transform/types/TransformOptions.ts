import type { Manifest } from '../../manifest/types/Manifest.ts';

export interface TransformOptions {
  manifest: Manifest;
  lodash: boolean;
  subpathImports: boolean;
  excludeFunctions: ReadonlySet<string>;
}
