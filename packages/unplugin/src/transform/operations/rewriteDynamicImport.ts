import { getStringValue } from './utils/getStringValue.ts';
import { hasDynamicSource } from './utils/hasDynamicSource.ts';
import type { AstNode } from '../../types/AstNode.ts';
import type { ReplaceContext } from '../types/ReplaceContext.ts';

export function rewriteDynamicImport({ source: argument }: AstNode, context: ReplaceContext) {
  const { code, options, output, keptImports } = context;
  const source = getStringValue(argument);

  if (source == null) {
    if (hasDynamicSource(argument, context)) {
      keptImports.push({ source, name: null, text: `import(${code.slice(argument.start, argument.end)})` });
    }
    return;
  }

  if (!options.sourcePattern.test(source)) {
    return;
  }

  const path = options.replaceModule?.(source);

  if (path == null) {
    keptImports.push({ source, name: null, text: `import('${source}')` });
    return;
  }

  output.overwrite(argument.start + 1, argument.end - 1, path);
}
