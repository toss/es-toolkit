import type { Subpath } from '../../manifest/types/Subpath.ts';

export interface Library {
  source: string;
  isLodash: boolean;
  subpathByName: Map<string, Subpath>;
}
