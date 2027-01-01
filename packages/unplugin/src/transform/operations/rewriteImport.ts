import { createLocalName } from './utils/createLocalName.ts';
import { formatDeclaration } from './utils/formatDeclaration.ts';
import { getMemberName } from './utils/getMemberName.ts';
import { getNamespaceUsage } from './utils/getNamespaceUsage.ts';
import { isTypeSpecifier } from './utils/isTypeSpecifier.ts';
import { isWritten } from './utils/isWritten.ts';
import { unwrapTypeAssertions } from './utils/unwrapTypeAssertions.ts';
import type { AstNode } from '../../types/AstNode.ts';
import { getSpecifierName } from '../../utils/getSpecifierName.ts';
import type { ImportReplacement } from '../types/ImportReplacement.ts';
import type { ReplaceContext } from '../types/ReplaceContext.ts';

export function rewriteImport(declaration: AstNode, context: ReplaceContext) {
  const { options, keptImports } = context;
  const source = declaration.source.value;

  if (declaration.importKind === 'type' || declaration.phase != null || declaration.attributes?.length > 0) {
    return;
  }

  if (!options.sourcePattern.test(source)) {
    return;
  }

  if (options.isNamespace(source, '*')) {
    rewriteImportedNames(declaration, source, context);
    return;
  }

  const path = options.replaceModule?.(source);

  if (path == null) {
    keptImports.push({ source, name: null, text: source });
    return;
  }

  rewriteImportedModule(declaration, path, context);
}

function rewriteImportedNames(declaration: AstNode, source: string, context: ReplaceContext) {
  const { options, scopes, output, localNameByReplacement, keptImports, replacedNamespaces } = context;
  const statements: string[] = [];
  const keptSpecifiers: AstNode[] = [];

  if (declaration.specifiers.length === 0) {
    keptImports.push({ source, name: null, text: `import '${source}'` });
    return;
  }

  for (const specifier of declaration.specifiers) {
    if (specifier.importKind === 'type') {
      keptSpecifiers.push(specifier);
      continue;
    }

    const name = getImportedName(specifier);

    if (!options.isNamespace(source, name)) {
      const replacement = options.replace(source, name);

      if (replacement != null) {
        statements.push(formatImport(replacement, specifier.local.name));
        continue;
      }

      keptSpecifiers.push(specifier);

      if (!isTypeSpecifier(specifier, context)) {
        keptImports.push({ source, name, text: name });
      }
      continue;
    }

    const binding = scopes.bindingByDeclaration.get(specifier.local)!;
    const usage = getNamespaceUsage(binding, source, name, context);

    if (usage.type === 'unsupported') {
      keptSpecifiers.push(specifier);
      keptImports.push(...usage.keptImports);
      continue;
    }

    if (usage.type === 'value') {
      const namespace = options.replaceNamespace?.(source);

      if (namespace == null) {
        keptSpecifiers.push(specifier);
        continue;
      }

      replacedNamespaces.push(namespace);
      statements.push(formatImport(namespace, binding.name));
      continue;
    }

    for (const { node, name, replacement, isPlaceholder } of usage.uses) {
      const key = `${replacement.path}#${replacement.imported}`;
      const localName = localNameByReplacement.get(key) ?? createLocalName(name, scopes.usedNames);

      if (!localNameByReplacement.has(key)) {
        localNameByReplacement.set(key, localName);
        scopes.usedNames.add(localName);
        statements.push(formatImport(replacement, localName));
      }

      output.overwrite(node.start, node.end, isPlaceholder ? `${localName}.placeholder` : localName);
    }
  }

  if (keptSpecifiers.length === declaration.specifiers.length) {
    return;
  }

  if (keptSpecifiers.length > 0) {
    statements.push(formatDeclaration(declaration, keptSpecifiers, context));
  }

  // Without a semicolon, the lines before and after the removed import could become one statement.
  output.overwrite(declaration.start, declaration.end, statements.join(' ') || ';');
}

function rewriteImportedModule(declaration: AstNode, path: string, context: ReplaceContext) {
  const { scopes, output, keptImports } = context;
  const { source, specifiers } = declaration;

  if (specifiers.every((x: AstNode) => getImportedName(x) === 'default')) {
    output.overwrite(source.start + 1, source.end - 1, path);
    return;
  }

  if (specifiers.length > 1 || specifiers[0].type !== 'ImportNamespaceSpecifier') {
    keptImports.push({ source: source.value, name: null, text: source.value });
    return;
  }

  const { local } = specifiers[0];
  const { references } = scopes.bindingByDeclaration.get(local)!;
  let defaultReads = 0;

  for (const reference of references) {
    const { node, parents } = unwrapTypeAssertions(reference);
    const [parent, grandparent] = parents;

    if (parent.type === 'MemberExpression' && parent.object === node && getMemberName(parent) === 'default') {
      if (isWritten(parent, grandparent)) {
        keptImports.push({ source: source.value, name: null, text: source.value });
        return;
      }

      defaultReads++;
      continue;
    }

    if (isWritten(node, parent)) {
      keptImports.push({ source: source.value, name: null, text: source.value });
      return;
    }
  }

  if (defaultReads === references.length) {
    output.overwrite(source.start + 1, source.end - 1, path);
    return;
  }

  // Without ES module interop, TypeScript code calls the namespace of `import * as debounce` itself.
  if (defaultReads === 0) {
    output.overwrite(declaration.start, declaration.end, `import ${local.name} from '${path}';`);
    return;
  }

  keptImports.push({ source: source.value, name: null, text: source.value });
}

function getImportedName(specifier: AstNode) {
  switch (specifier.type) {
    case 'ImportDefaultSpecifier': {
      return 'default';
    }
    case 'ImportNamespaceSpecifier': {
      return '*';
    }
    default: {
      return getSpecifierName(specifier.imported);
    }
  }
}

function formatImport({ path, imported }: ImportReplacement, localName: string) {
  if (imported === 'default') {
    return `import ${localName} from '${path}';`;
  }

  if (imported === localName) {
    return `import { ${imported} } from '${path}';`;
  }

  return `import { ${imported} as ${localName} } from '${path}';`;
}
