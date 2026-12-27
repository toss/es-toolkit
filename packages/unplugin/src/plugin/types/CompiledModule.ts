import type { TransformResult } from '../../transform/types/TransformResult.ts';

export interface CompiledModule {
  resource?: string;
  buildInfo?: { esToolkit?: Pick<TransformResult, 'keptLodash' | 'usesCompatObject'> };
}
