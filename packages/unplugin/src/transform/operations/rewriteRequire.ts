import { createLocalName } from './utils/createLocalName.ts';
import { getLibraryUsage } from './utils/getLibraryUsage.ts';
import { getMemberName } from './utils/getMemberName.ts';
import { getPropertyName } from './utils/getPropertyName.ts';
import { getReplacement } from './utils/getReplacement.ts';
import { getStringValue } from './utils/getStringValue.ts';
import { isLodashSource } from './utils/isLodashSource.ts';
import { isWritten } from './utils/isWritten.ts';
import type { Subpath } from '../../manifest/types/Subpath.ts';
import type { AstNode } from '../../types/AstNode.ts';
import type { Reference } from '../scopes/types/Reference.ts';
import type { Library } from '../types/Library.ts';
import type { TransformContext } from '../types/TransformContext.ts';

export function rewriteRequire({ node, parents }: Reference, context: TransformContext) {
  const { code, options, output, keptLodash } = context;

  if (node.arguments.length !== 1) {
    return;
  }

  const [argument] = node.arguments;
  const source = getStringValue(argument);

  if (source == null) {
    if (options.lodash && isLodashSource(argument, context)) {
      keptLodash.add(`require(${code.slice(argument.start, argument.end)})`);
    }
    return;
  }

  const replacement = getReplacement(source, options);

  switch (replacement?.type) {
    case 'library': {
      rewriteLibraryRequire({ node, parents }, replacement.library, context);
      break;
    }
    case 'function': {
      output.overwrite(argument.start + 1, argument.end - 1, replacement.path);
      break;
    }
    case 'unsupported': {
      keptLodash.add(source);
      break;
    }
  }
}

function rewriteLibraryRequire({ node, parents }: Reference, library: Library, context: TransformContext) {
  const [parent, grandparent] = parents;

  if (parent.type === 'MemberExpression' && parent.object === node) {
    rewriteRequiredMember(parent, grandparent, library, context);
    return;
  }

  if (parent.type === 'VariableDeclarator' && parent.id.type === 'Identifier') {
    rewriteRequiredLibrary(parent, parents, library, context);
    return;
  }

  if (parent.type === 'VariableDeclarator' && parent.id.type === 'ObjectPattern') {
    rewriteRequiredFunctions(parent, library, context);
    return;
  }

  if (library.isLodash) {
    context.keptLodash.add(`require('${library.source}')`);
  }
}

function rewriteRequiredMember(member: AstNode, parent: AstNode, library: Library, context: TransformContext) {
  const { options, output, keptLodash } = context;
  const name = getMemberName(member);

  if (name == null) {
    if (library.isLodash) {
      keptLodash.add(`require('${library.source}')`);
    }
    return;
  }

  const subpath = library.subpathByName.get(name);

  if (subpath == null || isWritten(member, parent)) {
    if (library.isLodash && !options.excludeFunctions.has(name)) {
      keptLodash.add(`require('${library.source}').${name}`);
    }
    return;
  }

  const { path, imported } = subpath;

  output.overwrite(
    member.start,
    member.end,
    imported === 'default' ? `require('${path}')` : `require('${path}').${imported}`
  );
}

function rewriteRequiredLibrary(declarator: AstNode, parents: AstNode[], library: Library, context: TransformContext) {
  const { scopes, output, keptLodash } = context;
  const [, declaration, statement] = parents;
  const isExported = statement?.type === 'ExportNamedDeclaration';
  const binding = scopes.bindingByDeclaration.get(declarator.id)!;
  const usage = getLibraryUsage(binding, library, context, { allowPlaceholders: library.isLodash });

  if (usage.type === 'unsupported') {
    if (library.isLodash) {
      for (const reason of usage.reasons) {
        keptLodash.add(reason);
      }
    }
    return;
  }

  if (usage.type === 'value' || isExported) {
    if (library.isLodash) {
      context.usesCompatObject = true;
      output.overwrite(declarator.init.start, declarator.init.end, `require('es-toolkit/compat').default`);
    }
    return;
  }

  const declarators: string[] = [];
  const localNameByName = new Map<string, string>();

  for (const { node, name, isPlaceholder } of usage.uses) {
    const localName = localNameByName.get(name) ?? createLocalName(name, scopes.usedNames);

    if (!localNameByName.has(name)) {
      localNameByName.set(name, localName);
      scopes.usedNames.add(localName);
      declarators.push(formatRequireDeclarator(library.subpathByName.get(name)!, localName));
    }

    output.overwrite(node.start, node.end, isPlaceholder ? `${localName}.placeholder` : localName);
  }

  if (declarators.length > 0) {
    output.overwrite(declarator.start, declarator.end, declarators.join(', '));
    return;
  }

  if (declaration.declarations.length === 1) {
    output.overwrite(declaration.start, declaration.end, ';');
    return;
  }

  output.overwrite(declarator.start, declarator.end, `${binding.name} = undefined`);
}

function rewriteRequiredFunctions(declarator: AstNode, library: Library, context: TransformContext) {
  const { code, options, output, keptLodash } = context;
  const { id, init } = declarator;
  const declarators: string[] = [];
  const keptProperties: string[] = [];

  // `...rest` and `[name]` read functions that are only known at runtime.
  if (id.properties.some((x: AstNode) => getPropertyName(x) == null)) {
    if (library.isLodash) {
      keptLodash.add(`${code.slice(id.start, id.end)} = require('${library.source}')`);
    }
    return;
  }

  for (const property of id.properties) {
    const name = getPropertyName(property)!;
    const subpath = library.subpathByName.get(name);

    if (subpath != null && property.value.type !== 'AssignmentPattern') {
      declarators.push(formatRequireDeclarator(subpath, code.slice(property.value.start, property.value.end)));
      continue;
    }

    keptProperties.push(code.slice(property.start, property.end));

    if (library.isLodash && !options.excludeFunctions.has(name)) {
      keptLodash.add(name);
    }
  }

  if (declarators.length === 0) {
    return;
  }

  if (keptProperties.length > 0) {
    declarators.push(`{ ${keptProperties.join(', ')} } = ${code.slice(init.start, init.end)}`);
  }

  output.overwrite(declarator.start, declarator.end, declarators.join(', '));
}

function formatRequireDeclarator({ path, imported }: Subpath, localName: string) {
  if (imported === 'default') {
    return `${localName} = require('${path}')`;
  }

  if (imported === localName) {
    return `{ ${imported} } = require('${path}')`;
  }

  return `{ ${imported}: ${localName} } = require('${path}')`;
}
