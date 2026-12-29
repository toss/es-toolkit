import { createLocalName } from './utils/createLocalName.ts';
import { getMemberName } from './utils/getMemberName.ts';
import { getNamespaceUsage } from './utils/getNamespaceUsage.ts';
import { getPropertyName } from './utils/getPropertyName.ts';
import { getStringValue } from './utils/getStringValue.ts';
import { hasDynamicSource } from './utils/hasDynamicSource.ts';
import { isWritten } from './utils/isWritten.ts';
import type { AstNode } from '../../types/AstNode.ts';
import type { Reference } from '../scopes/types/Reference.ts';
import type { ImportReplacement } from '../types/ImportReplacement.ts';
import type { ReplaceContext } from '../types/ReplaceContext.ts';

export function rewriteRequire({ node, parents }: Reference, context: ReplaceContext) {
  const { code, options, output, keptImports } = context;

  if (node.arguments.length !== 1) {
    return;
  }

  const [argument] = node.arguments;
  const source = getStringValue(argument);

  if (source == null) {
    if (hasDynamicSource(argument, context)) {
      keptImports.push({ source, name: null, text: `require(${code.slice(argument.start, argument.end)})` });
    }
    return;
  }

  if (!options.sourcePattern.test(source)) {
    return;
  }

  if (options.isNamespace(source, '*')) {
    rewriteRequiredNamespace({ node, parents }, source, context);
    return;
  }

  const path = options.replaceModule?.(source);

  if (path == null) {
    keptImports.push({ source, name: null, text: source });
    return;
  }

  output.overwrite(argument.start + 1, argument.end - 1, path);
}

function rewriteRequiredNamespace({ node, parents }: Reference, source: string, context: ReplaceContext) {
  const [parent, grandparent] = parents;

  if (parent.type === 'MemberExpression' && parent.object === node) {
    rewriteRequiredMember(parent, grandparent, source, context);
    return;
  }

  if (parent.type === 'VariableDeclarator' && parent.id.type === 'Identifier') {
    rewriteRequiredVariable(parent, parents, source, context);
    return;
  }

  if (parent.type === 'VariableDeclarator' && parent.id.type === 'ObjectPattern') {
    rewriteRequiredPattern(parent, source, context);
    return;
  }

  context.keptImports.push({ source, name: null, text: `require('${source}')` });
}

function rewriteRequiredMember(member: AstNode, parent: AstNode, source: string, context: ReplaceContext) {
  const { options, output, keptImports } = context;
  const name = getMemberName(member);

  if (name == null) {
    keptImports.push({ source, name, text: `require('${source}')` });
    return;
  }

  const replacement = options.replace(source, name);

  if (replacement == null || isWritten(member, parent)) {
    keptImports.push({ source, name, text: `require('${source}').${name}` });
    return;
  }

  const { path, imported } = replacement;

  output.overwrite(
    member.start,
    member.end,
    imported === 'default' ? `require('${path}')` : `require('${path}').${imported}`
  );
}

function rewriteRequiredVariable(declarator: AstNode, parents: AstNode[], source: string, context: ReplaceContext) {
  const { options, scopes, output, keptImports, replacedNamespaces } = context;
  const [, declaration, statement] = parents;
  const binding = scopes.bindingByDeclaration.get(declarator.id)!;
  const usage = getNamespaceUsage(binding, source, '*', context);

  if (usage.type === 'unsupported') {
    keptImports.push(...usage.keptImports);
    return;
  }

  if (usage.type === 'value' || statement?.type === 'ExportNamedDeclaration') {
    const namespace = options.replaceNamespace?.(source);

    if (namespace != null) {
      const { path, imported } = namespace;

      replacedNamespaces.push(namespace);
      output.overwrite(declarator.init.start, declarator.init.end, `require('${path}').${imported}`);
    }
    return;
  }

  const declarators: string[] = [];
  const localNameByName = new Map<string, string>();

  for (const { node, name, replacement, isPlaceholder } of usage.uses) {
    const localName = localNameByName.get(name) ?? createLocalName(name, scopes.usedNames);

    if (!localNameByName.has(name)) {
      localNameByName.set(name, localName);
      scopes.usedNames.add(localName);
      declarators.push(formatRequireDeclarator(replacement, localName));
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

function rewriteRequiredPattern({ start, end, id, init }: AstNode, source: string, context: ReplaceContext) {
  const { code, options, output, keptImports } = context;
  const declarators: string[] = [];
  const keptProperties: string[] = [];

  // `...rest` and `[name]` read functions that are only known at runtime.
  if (id.properties.some((x: AstNode) => getPropertyName(x) == null)) {
    keptImports.push({ source, name: null, text: `${code.slice(id.start, id.end)} = require('${source}')` });
    return;
  }

  for (const property of id.properties) {
    const name = getPropertyName(property)!;
    const replacement = options.replace(source, name);

    if (replacement == null || property.value.type === 'AssignmentPattern') {
      keptProperties.push(code.slice(property.start, property.end));
      keptImports.push({ source, name, text: name });
      continue;
    }

    declarators.push(formatRequireDeclarator(replacement, code.slice(property.value.start, property.value.end)));
  }

  if (declarators.length === 0) {
    return;
  }

  if (keptProperties.length > 0) {
    declarators.push(`{ ${keptProperties.join(', ')} } = ${code.slice(init.start, init.end)}`);
  }

  output.overwrite(start, end, declarators.join(', '));
}

function formatRequireDeclarator({ path, imported }: ImportReplacement, localName: string) {
  if (imported === 'default') {
    return `${localName} = require('${path}')`;
  }

  if (imported === localName) {
    return `{ ${imported} } = require('${path}')`;
  }

  return `{ ${imported}: ${localName} } = require('${path}')`;
}
