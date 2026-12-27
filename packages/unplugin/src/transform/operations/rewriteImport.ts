import { createLocalName } from './utils/createLocalName.ts';
import { formatDeclaration } from './utils/formatDeclaration.ts';
import { getLibraryUsage } from './utils/getLibraryUsage.ts';
import { getMemberName } from './utils/getMemberName.ts';
import { getReplacement } from './utils/getReplacement.ts';
import { isTypeSpecifier } from './utils/isTypeSpecifier.ts';
import type { Subpath } from '../../manifest/types/Subpath.ts';
import type { AstNode } from '../../types/AstNode.ts';
import { getSpecifierName } from '../../utils/getSpecifierName.ts';
import type { Library } from '../types/Library.ts';
import type { TransformContext } from '../types/TransformContext.ts';

export function rewriteImport(declaration: AstNode, context: TransformContext) {
  if (declaration.importKind === 'type' || declaration.phase != null || declaration.attributes?.length > 0) {
    return;
  }

  const source = declaration.source.value;
  const replacement = getReplacement(source, context.options);

  switch (replacement?.type) {
    case 'library': {
      rewriteLibraryImport(declaration, replacement.library, context);
      break;
    }
    case 'function': {
      rewriteFunctionImport(declaration, replacement.path, context);
      break;
    }
    case 'unsupported': {
      context.keptLodash.add(source);
      break;
    }
  }
}

function rewriteLibraryImport(declaration: AstNode, library: Library, context: TransformContext) {
  const { options, scopes, output, localNameBySubpath, keptLodash } = context;
  const statements: string[] = [];
  const keptSpecifiers: AstNode[] = [];

  if (declaration.specifiers.length === 0) {
    if (library.isLodash) {
      keptLodash.add(`import '${library.source}'`);
    }
    return;
  }

  for (const specifier of declaration.specifiers) {
    if (specifier.importKind === 'type') {
      keptSpecifiers.push(specifier);
      continue;
    }

    const name = getImportedName(specifier);

    if (name !== 'default' && name !== '*') {
      const subpath = library.subpathByName.get(name);

      if (subpath != null) {
        statements.push(formatImport(subpath, specifier.local.name));
        continue;
      }

      keptSpecifiers.push(specifier);

      if (library.isLodash && !options.excludeFunctions.has(name) && !isTypeSpecifier(specifier, context)) {
        keptLodash.add(name);
      }
      continue;
    }

    if (name === 'default' && !library.isLodash && library.source !== 'es-toolkit/compat') {
      keptSpecifiers.push(specifier);
      continue;
    }

    const binding = scopes.bindingByDeclaration.get(specifier.local)!;
    // Lodash treats `_` of `import * as _` as a placeholder, but a namespace of es-toolkit is never one.
    const allowPlaceholders = library.isLodash || name === 'default';
    const usage = getLibraryUsage(binding, library, context, { allowPlaceholders });

    if (usage.type === 'functions') {
      for (const { node, name, isPlaceholder } of usage.uses) {
        const subpath = library.subpathByName.get(name)!;
        const key = `${subpath.path}#${subpath.imported}`;
        const localName = localNameBySubpath.get(key) ?? createLocalName(name, scopes.usedNames);

        if (!localNameBySubpath.has(key)) {
          localNameBySubpath.set(key, localName);
          scopes.usedNames.add(localName);
          statements.push(formatImport(subpath, localName));
        }

        output.overwrite(node.start, node.end, isPlaceholder ? `${localName}.placeholder` : localName);
      }
      continue;
    }

    if (library.isLodash && usage.type === 'value') {
      context.usesCompatObject = true;
      statements.push(`import ${binding.name} from 'es-toolkit/compat';`);
      continue;
    }

    keptSpecifiers.push(specifier);

    if (library.isLodash && usage.type === 'unsupported') {
      for (const reason of usage.reasons) {
        keptLodash.add(reason);
      }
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

function rewriteFunctionImport(declaration: AstNode, path: string, context: TransformContext) {
  const { scopes, output, keptLodash } = context;
  const { source, specifiers } = declaration;

  if (specifiers.every((x: AstNode) => getImportedName(x) === 'default')) {
    output.overwrite(source.start + 1, source.end - 1, path);
    return;
  }

  if (specifiers.length > 1 || specifiers[0].type !== 'ImportNamespaceSpecifier') {
    keptLodash.add(source.value);
    return;
  }

  const { local } = specifiers[0];
  let defaultReads = 0;
  let otherReads = 0;

  for (const { node, parents } of scopes.bindingByDeclaration.get(local)!.references) {
    const [parent] = parents;

    if (parent.type === 'MemberExpression' && parent.object === node && getMemberName(parent) === 'default') {
      defaultReads++;
    } else {
      otherReads++;
    }
  }

  if (otherReads === 0) {
    output.overwrite(source.start + 1, source.end - 1, path);
    return;
  }

  // Without ES module interop, TypeScript code calls the namespace of `import * as debounce` itself.
  if (defaultReads === 0) {
    output.overwrite(declaration.start, declaration.end, `import ${local.name} from '${path}';`);
    return;
  }

  keptLodash.add(source.value);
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

function formatImport({ path, imported }: Subpath, localName: string) {
  if (imported === 'default') {
    return `import ${localName} from '${path}';`;
  }

  if (imported === localName) {
    return `import { ${imported} } from '${path}';`;
  }

  return `import { ${imported} as ${localName} } from '${path}';`;
}
