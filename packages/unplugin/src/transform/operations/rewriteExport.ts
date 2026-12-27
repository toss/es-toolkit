import { formatDeclaration } from './utils/formatDeclaration.ts';
import { getReplacement } from './utils/getReplacement.ts';
import type { AstNode } from '../../types/AstNode.ts';
import { getSpecifierName } from '../../utils/getSpecifierName.ts';
import type { Library } from '../types/Library.ts';
import type { TransformContext } from '../types/TransformContext.ts';

export function rewriteExport(declaration: AstNode, context: TransformContext) {
  const { options, output, keptLodash } = context;

  if (declaration.source == null || declaration.exportKind === 'type' || declaration.attributes?.length > 0) {
    return;
  }

  const { source, specifiers } = declaration;
  const replacement = getReplacement(source.value, options);

  switch (replacement?.type) {
    case 'library': {
      rewriteLibraryExport(declaration, replacement.library, context);
      break;
    }
    case 'function': {
      if (specifiers.some((x: AstNode) => getSpecifierName(x.local) !== 'default')) {
        keptLodash.add(source.value);
        break;
      }

      output.overwrite(source.start + 1, source.end - 1, replacement.path);
      break;
    }
    case 'unsupported': {
      keptLodash.add(source.value);
      break;
    }
  }
}

function rewriteLibraryExport(declaration: AstNode, library: Library, context: TransformContext) {
  const { code, options, output, keptLodash } = context;
  const statements: string[] = [];
  const keptSpecifiers: AstNode[] = [];

  for (const specifier of declaration.specifiers) {
    if (specifier.exportKind === 'type') {
      keptSpecifiers.push(specifier);
      continue;
    }

    const name = getSpecifierName(specifier.local);
    const exported = code.slice(specifier.exported.start, specifier.exported.end);

    if (name === 'default' && library.isLodash) {
      context.usesCompatObject = true;
      statements.push(formatExport('default', exported, 'es-toolkit/compat'));
      continue;
    }

    const subpath = library.subpathByName.get(name);

    if (subpath != null) {
      statements.push(formatExport(subpath.imported, exported, subpath.path));
      continue;
    }

    keptSpecifiers.push(specifier);

    if (library.isLodash && !options.excludeFunctions.has(name)) {
      keptLodash.add(name);
    }
  }

  if (statements.length === 0) {
    return;
  }

  if (keptSpecifiers.length > 0) {
    statements.push(formatDeclaration(declaration, keptSpecifiers, context));
  }

  output.overwrite(declaration.start, declaration.end, statements.join(' '));
}

function formatExport(name: string, exported: string, path: string) {
  if (name === exported) {
    return `export { ${name} } from '${path}';`;
  }

  return `export { ${name} as ${exported} } from '${path}';`;
}
