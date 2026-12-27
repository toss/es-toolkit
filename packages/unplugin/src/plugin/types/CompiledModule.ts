import type { LodashUsage } from '../../lodash/types/LodashUsage.ts';

export interface CompiledModule {
  resource?: string;
  buildInfo?: { esToolkit?: LodashUsage };
}
