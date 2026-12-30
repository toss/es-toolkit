import { formatDeclaration } from './utils/formatDeclaration.ts';
import type { AstNode } from '../../types/AstNode.ts';
import { getSpecifierName } from '../../utils/getSpecifierName.ts';
import type { ImportReplacement } from '../types/ImportReplacement.ts';
import type { ReplaceContext } from '../types/ReplaceContext.ts';

export function rewriteExport(declaration: AstNode, context: ReplaceContext) {
  const { options, output, keptImports } = context;

  if (declaration.source == null || declaration.exportKind === 'type' || declaration.attributes?.length > 0) {
    return;
  }

  const { start, end, value: source } = declaration.source;

  if (!options.sourcePattern.test(source)) {
    return;
  }

  if (options.isNamespace(source, '*')) {
    rewriteExportedNames(declaration, source, context);
    return;
  }

  const path = options.replaceModule?.(source);

  if (path == null || declaration.specifiers.some((x: AstNode) => getSpecifierName(x.local) !== 'default')) {
    keptImports.push({ source, name: null, text: source });
    return;
  }

  output.overwrite(start + 1, end - 1, path);
}

function rewriteExportedNames(declaration: AstNode, source: string, context: ReplaceContext) {
  const { code, options, output, keptImports, replacedNamespaces } = context;
  const statements: string[] = [];
  const keptSpecifiers: AstNode[] = [];

  for (const specifier of declaration.specifiers) {
    if (specifier.exportKind === 'type') {
      keptSpecifiers.push(specifier);
      continue;
    }

    const name = getSpecifierName(specifier.local);
    const exported = code.slice(specifier.exported.start, specifier.exported.end);
    const namespace = options.isNamespace(source, name) ? options.replaceNamespace?.(source) : null;

    if (namespace != null) {
      replacedNamespaces.push(namespace);
      statements.push(formatExport(namespace, exported));
      continue;
    }

    const replacement = options.replace(source, name);

    if (replacement == null) {
      keptSpecifiers.push(specifier);
      keptImports.push({ source, name, text: name });
      continue;
    }

    statements.push(formatExport(replacement, exported));
  }

  if (statements.length === 0) {
    return;
  }

  if (keptSpecifiers.length > 0) {
    statements.push(formatDeclaration(declaration, keptSpecifiers, context));
  }

  output.overwrite(declaration.start, declaration.end, statements.join(' '));
}

function formatExport({ path, imported }: ImportReplacement, exported: string) {
  if (imported === exported) {
    return `export { ${imported} } from '${path}';`;
  }

  return `export { ${imported} as ${exported} } from '${path}';`;
}
