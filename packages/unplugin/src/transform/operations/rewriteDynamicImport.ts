import { getReplacement } from './utils/getReplacement.ts';
import { getStringValue } from './utils/getStringValue.ts';
import { isLodashSource } from './utils/isLodashSource.ts';
import type { AstNode } from '../../types/AstNode.ts';
import type { TransformContext } from '../types/TransformContext.ts';

export function rewriteDynamicImport({ source: argument }: AstNode, context: TransformContext) {
  const { code, options, output, keptLodash } = context;
  const source = getStringValue(argument);

  if (source == null) {
    if (options.lodash && isLodashSource(argument, context)) {
      keptLodash.add(`import(${code.slice(argument.start, argument.end)})`);
    }
    return;
  }

  const replacement = getReplacement(source, options);

  switch (replacement?.type) {
    case 'library': {
      if (replacement.library.isLodash) {
        keptLodash.add(`import('${source}')`);
      }
      break;
    }
    case 'function': {
      output.overwrite(argument.start + 1, argument.end - 1, replacement.path);
      break;
    }
    case 'unsupported': {
      keptLodash.add(`import('${source}')`);
      break;
    }
  }
}
