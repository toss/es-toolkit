import { isTypeSpecifier } from './isTypeSpecifier.ts';
import type { AstNode } from '../../../types/AstNode.ts';
import type { TransformContext } from '../../types/TransformContext.ts';

export function formatDeclaration(declaration: AstNode, specifiers: AstNode[], context: TransformContext) {
  const keyword = declaration.type === 'ImportDeclaration' ? 'import' : 'export';
  const source = declaration.source.raw;
  const named: string[] = [];
  const unnamed: string[] = [];

  for (const specifier of specifiers) {
    const text = context.code.slice(specifier.start, specifier.end);

    if (specifier.type === 'ImportSpecifier' || specifier.type === 'ExportSpecifier') {
      named.push(text);
    } else {
      unnamed.push(text);
    }
  }

  // `import { type A } from 'a'` may leave `import 'a'` behind when it is compiled. `import type` never does.
  if (unnamed.length === 0 && specifiers.every(x => isTypeSpecifier(x, context))) {
    const names = named.map(x => x.replace(/^type\s+/, ''));

    return `${keyword} type { ${names.join(', ')} } from ${source};`;
  }

  if (named.length > 0) {
    unnamed.push(`{ ${named.join(', ')} }`);
  }

  return `${keyword} ${unnamed.join(', ')} from ${source};`;
}
