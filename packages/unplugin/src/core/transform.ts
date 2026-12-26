import MagicString, { type SourceMap } from 'magic-string';
import { type AstNode, isScript, nameOf, parseModule, staticMemberName, staticString } from './ast.ts';
import type { Manifest, Subpath } from './manifest.ts';
import { analyzeScopes, type Binding, type Reference } from './scope.ts';
import { analyzeUsage, isWritten, staticPropertyName, type Usage } from './usage.ts';

/**
 * Matches code that may import Lodash or es-toolkit. Modules that do not match are never parsed.
 */
export const IMPORT_HINT = /['"`](?:lodash|es-toolkit)/;

const LODASH_HINT = /['"`]lodash(?:-es)?(?:[./][^'"`]*)?['"`]/;
const LODASH_ROOT = /^lodash(?:-es)?$/;
const LODASH_SUBPATH = /^lodash(?:-es)?\/(\w+)(?:\.js)?$/;
const LODASH_PACKAGE = /^lodash\.(\w+)$/;
const LODASH_ANY = /^lodash(?:-es)?(?:[./]|$)/;

const COMPAT = 'es-toolkit/compat';

export interface TransformOptions {
  manifest: Manifest;
  /** Whether to replace Lodash with `es-toolkit/compat`. */
  lodash: boolean;
  /** Whether to rewrite es-toolkit imports to subpaths. */
  subpathImports: boolean;
  /** Lodash functions that should stay in Lodash. */
  excludeFunctions: ReadonlySet<string>;
}

export interface TransformResult {
  /** The new code and its source map, or `null` if nothing changed. */
  output: { code: string; map: SourceMap } | null;
  /** What still uses Lodash in the module, such as `sortedUniq` or `_.chain`. */
  keptLodash: string[];
  /** Whether the module now uses the default object of `es-toolkit/compat`, which holds every function. */
  usesCompatObject: boolean;
}

/** A library imported as a whole, from its root or from the barrel file of a category. */
interface Library {
  isLodash: boolean;
  source: string;
  find(name: string): Subpath | undefined;
}

/** A specifier of an import or export declaration that can be moved to a subpath. */
type MoveSpecifier = (specifier: AstNode) => string[] | null;

/**
 * Rewrites the imports of a module.
 *
 * It replaces Lodash with `es-toolkit/compat/{function}`, and imports from es-toolkit barrel files with per-function
 * subpaths. Code that cannot be moved without changing what it does is left as it is.
 *
 * @param code - The code of the module.
 * @param id - The id of the module.
 * @param options - What to rewrite.
 * @returns The new code, and what still uses Lodash.
 *
 * @example
 * transformModule(`import { chunk } from 'lodash';`, 'main.js', options).output.code;
 * // Returns: `import chunk from 'es-toolkit/compat/chunk';`
 */
export function transformModule(code: string, id: string, options: TransformOptions): TransformResult {
  const { manifest, excludeFunctions } = options;
  const keptLodash = new Set<string>();
  let usesCompatObject = false;

  if (!IMPORT_HINT.test(code)) {
    return { output: null, keptLodash: [], usesCompatObject };
  }

  // A component that is not compiled yet may start with a tag, and `<script>…</script>` alone is valid JSX.
  const parsed = isScript(id) || !/^\s*</.test(code) ? parseModule(code, id) : null;

  if (parsed == null) {
    const mentionsLodash = options.lodash && LODASH_HINT.test(code);
    const reason = isScript(id)
      ? '(the file could not be parsed)'
      : '(the file is not compiled yet: put this plugin after the one that compiles it)';

    return { output: null, keptLodash: mentionsLodash ? [reason] : [], usesCompatObject };
  }

  const { program, isTypeScript } = parsed;
  const scopes = analyzeScopes(program);
  const output = new MagicString(code);
  /** Local names of the functions imported for `_.fn`, shared by the import declarations of the module. */
  const importedNames = new Map<string, string>();
  const compatSubpaths = manifest.entries.get(COMPAT)!;

  for (const statement of program.body) {
    switch (statement.type) {
      case 'ImportDeclaration':
        rewriteImport(statement);
        break;
      case 'ExportNamedDeclaration':
        if (statement.source != null) {
          rewriteExport(statement);
        }
        break;
      case 'ExportAllDeclaration':
        if (options.lodash && statement.exportKind !== 'type' && LODASH_ANY.test(statement.source.value)) {
          const alias = statement.exported != null ? ` as ${nameOf(statement.exported)}` : '';
          keptLodash.add(`export *${alias} from '${statement.source.value}'`);
        }
        break;
    }
  }

  for (const call of scopes.calls) {
    if (call.node.type === 'ImportExpression') {
      rewriteLiteralSource(call.node.source, source => `import('${source}')`);
    } else if (call.node.arguments.length === 1) {
      rewriteRequire(call);
    }
  }

  for (const { importKind, moduleReference } of scopes.importEquals) {
    if (importKind !== 'type') {
      rewriteLiteralSource(moduleReference.expression, source => `import = require('${source}')`);
    }
  }

  return {
    output: output.hasChanged()
      ? {
          code: output.toString(),
          map: output.generateMap({ hires: 'boundary', source: id, includeContent: true }),
        }
      : null,
    keptLodash: [...keptLodash],
    usesCompatObject,
  };

  function findLibrary(source: string): Library | null {
    if (options.lodash && LODASH_ROOT.test(source)) {
      return {
        isLodash: true,
        source,
        find: name => (excludeFunctions.has(name) ? undefined : compatSubpaths.get(name)),
      };
    }

    const subpaths = options.subpathImports ? manifest.entries.get(source) : undefined;

    return subpaths != null ? { isLodash: false, source, find: name => subpaths.get(name) } : null;
  }

  /** Reports Lodash that stays in the module, unless the user asked to leave the function alone. */
  function keep(library: Library, name: string, label: string = name): void {
    if (library.isLodash && !excludeFunctions.has(name)) {
      keptLodash.add(label);
    }
  }

  /**
   * Finds the subpath that replaces a Lodash module holding one function, such as `lodash/isEqual` or `lodash.isequal`.
   *
   * @returns The subpath, or `null` if the module is not one of them or has to stay.
   */
  function replaceFunctionModule(source: string | null, describe: (source: string) => string): string | null {
    if (source == null || !options.lodash || !LODASH_ANY.test(source) || LODASH_ROOT.test(source)) {
      return null;
    }

    const name =
      LODASH_SUBPATH.exec(source)?.[1] ??
      manifest.compatNamesByLowerCase.get(LODASH_PACKAGE.exec(source)?.[1] ?? '') ??
      '';

    if (excludeFunctions.has(name)) {
      return null;
    }

    const subpath = compatSubpaths.get(name);

    if (subpath == null) {
      keptLodash.add(describe(source));
      return null;
    }

    return subpath.path;
  }

  function replaceSource(literal: AstNode, path: string): void {
    const quote = code[literal.start];
    output.overwrite(literal.start, literal.end, `${quote}${path}${quote}`);
  }

  /** Rewrites `import('lodash/isEqual')` and `import x = require('lodash/isEqual')`, whose results are used as is. */
  function rewriteLiteralSource(node: AstNode, describe: (source: string) => string): void {
    const source = staticString(node);

    if (source == null) {
      keepDynamicSource(node, describe);
    } else if (options.lodash && LODASH_ROOT.test(source)) {
      keptLodash.add(describe(source));
    } else {
      const path = replaceFunctionModule(source, describe);

      if (path != null) {
        replaceSource(node, path);
      }
    }
  }

  /** Reports `require(name)` when the code shows that `name` is a Lodash module. */
  function keepDynamicSource(node: AstNode, describe: (source: string) => string): void {
    const declaration = scopes.resolve(node)?.declarations[0];
    const declarator = declaration != null ? findDeclarator(program, declaration) : null;
    const text = code.slice(node.start, node.end);
    const origin = declarator?.init != null ? code.slice(declarator.init.start, declarator.init.end) : text;

    if (options.lodash && /['"`]lodash(?:-es)?(?:[./'"`]|$)/.test(origin)) {
      keptLodash.add(describe(text).replaceAll("'", ''));
    }
  }

  function rewriteImport(declaration: AstNode): void {
    const source: string = declaration.source.value;

    if (declaration.importKind === 'type' || declaration.phase != null || declaration.attributes?.length > 0) {
      return;
    }

    const library = findLibrary(source);

    if (library == null) {
      rewriteFunctionImport(declaration, source);
      return;
    }

    if (declaration.specifiers.length === 0) {
      keep(library, '', `import '${source}'`);
      return;
    }

    rewriteDeclaration(declaration, 'import', specifier => {
      if (specifier.type === 'ImportNamespaceSpecifier' || importedName(specifier) === 'default') {
        return moveLibraryImport(library, specifier);
      }

      const name = importedName(specifier);
      const subpath = library.find(name);

      if (subpath == null) {
        // TypeScript erases imports that are only used as types, so they do not keep Lodash in the bundle.
        if (!isOnlyType(specifier)) {
          keep(library, name);
        }
        return null;
      }

      return [printImport(subpath, specifier.local.name)];
    });
  }

  /** Rewrites `_` of `import _ from 'lodash'` or `import * as _ from 'lodash'`. */
  function moveLibraryImport(library: Library, specifier: AstNode): string[] | null {
    const isNamespace = specifier.type === 'ImportNamespaceSpecifier';

    // The barrel files of es-toolkit have no default export. Only `es-toolkit/compat` does.
    if (!library.isLodash && !isNamespace && library.source !== COMPAT) {
      return null;
    }

    const binding = scopes.bindingOf(specifier.local)!;
    // A namespace object of es-toolkit is never a placeholder. For Lodash, `import * as _` is written to mean `_`.
    const usage = usageOf(binding, library, library.isLodash || !isNamespace);

    if (usage.type === 'static') {
      const added: string[] = [];

      replaceUses(usage, library, name => {
        const subpath = library.find(name)!;
        const key = `${subpath.path}#${subpath.imported}`;
        let local = importedNames.get(key);

        if (local == null) {
          local = createName(name);
          importedNames.set(key, local);
          added.push(printImport(subpath, local));
        }

        return local;
      });

      return added;
    }

    if (library.isLodash && usage.type === 'value') {
      usesCompatObject = true;
      return [`import ${binding.name} from '${COMPAT}';`];
    }

    keepUsage(library, usage);
    return null;
  }

  /** Rewrites `import isEqual from 'lodash/isEqual'`. */
  function rewriteFunctionImport(declaration: AstNode, source: string): void {
    const path = replaceFunctionModule(source, source => source);

    if (path == null) {
      return;
    }

    const others = declaration.specifiers.filter((specifier: AstNode) => importedName(specifier) !== 'default');

    if (others.length === 0) {
      replaceSource(declaration.source, path);
      return;
    }

    // Without ES module interop, TypeScript code calls the namespace itself: `import * as debounce from 'lodash/debounce'`.
    const [specifier] = declaration.specifiers;

    if (declaration.specifiers.length === 1 && specifier.type === 'ImportNamespaceSpecifier') {
      const { references } = scopes.bindingOf(specifier.local)!;
      const readsDefault = references.map(
        ({ node, parents: [parent] }) =>
          parent.type === 'MemberExpression' && parent.object === node && staticMemberName(parent) === 'default'
      );

      if (readsDefault.every(Boolean)) {
        replaceSource(declaration.source, path);
        return;
      }

      if (!readsDefault.some(Boolean)) {
        output.overwrite(declaration.start, declaration.end, `import ${specifier.local.name} from '${path}';`);
        return;
      }
    }

    keptLodash.add(source);
  }

  function rewriteExport(declaration: AstNode): void {
    const source: string = declaration.source.value;

    if (declaration.exportKind === 'type' || declaration.attributes?.length > 0) {
      return;
    }

    const library = findLibrary(source);

    if (library == null) {
      const path = replaceFunctionModule(source, source => source);

      if (path == null) {
        return;
      }

      if (declaration.specifiers.every((specifier: AstNode) => nameOf(specifier.local) === 'default')) {
        replaceSource(declaration.source, path);
      } else {
        keptLodash.add(source);
      }
      return;
    }

    rewriteDeclaration(declaration, 'export', specifier => {
      const name = nameOf(specifier.local);
      const exported = code.slice(specifier.exported.start, specifier.exported.end);

      if (name === 'default' && library.isLodash) {
        usesCompatObject = true;
        return [`export { ${printRename('default', exported)} } from '${COMPAT}';`];
      }

      const subpath = library.find(name);

      if (subpath == null) {
        keep(library, name);
        return null;
      }

      return [`export { ${printRename(subpath.imported, exported)} } from '${subpath.path}';`];
    });
  }

  /** Moves the specifiers of an import or export declaration that can be moved, and leaves the rest where they are. */
  function rewriteDeclaration(declaration: AstNode, keyword: 'import' | 'export', move: MoveSpecifier): void {
    const moved: string[] = [];
    const kept: AstNode[] = [];

    for (const specifier of declaration.specifiers) {
      const isType = specifier.importKind === 'type' || specifier.exportKind === 'type';
      const lines = isType ? null : move(specifier);

      if (lines == null) {
        kept.push(specifier);
      } else {
        moved.push(...lines);
      }
    }

    if (kept.length === declaration.specifiers.length) {
      return;
    }

    if (kept.length > 0) {
      moved.push(printKept(declaration, keyword, kept));
    }

    // An empty statement keeps the lines around the declaration apart when they have no semicolons.
    output.overwrite(declaration.start, declaration.end, moved.join(' ') || ';');
  }

  function printKept(declaration: AstNode, keyword: 'import' | 'export', kept: AstNode[]): string {
    const source = declaration.source.raw;
    const named = kept.filter(
      specifier => specifier.type === 'ImportSpecifier' || specifier.type === 'ExportSpecifier'
    );

    // `import { type A } from 'a'` may leave `import 'a'` behind when it is compiled. `import type` never does.
    if (named.length === kept.length && kept.every(isOnlyType)) {
      const names = named.map(specifier => textOf(specifier).replace(/^type\s+/, ''));
      return `${keyword} type { ${names.join(', ')} } from ${source};`;
    }

    const parts = kept.filter(specifier => !named.includes(specifier)).map(textOf);

    if (named.length > 0) {
      parts.push(`{ ${named.map(textOf).join(', ')} }`);
    }

    return `${keyword} ${parts.join(', ')} from ${source};`;
  }

  function isOnlyType(specifier: AstNode): boolean {
    if (specifier.importKind === 'type' || specifier.exportKind === 'type') {
      return true;
    }

    return (
      isTypeScript && specifier.type === 'ImportSpecifier' && scopes.bindingOf(specifier.local)?.references.length === 0
    );
  }

  function rewriteRequire({ node, parents }: Reference): void {
    const [argument] = node.arguments;
    const source = staticString(argument);

    if (source == null) {
      keepDynamicSource(argument, source => `require(${source})`);
      return;
    }

    const library = findLibrary(source);

    if (library == null) {
      const path = replaceFunctionModule(source, source => source);

      if (path != null) {
        replaceSource(argument, path);
      }
      return;
    }

    const [parent, grandparent] = parents;

    if (parent.type === 'MemberExpression' && parent.object === node) {
      const name = staticMemberName(parent);
      const subpath = name != null ? library.find(name) : undefined;

      if (subpath != null && !isWritten(parent, grandparent)) {
        output.overwrite(parent.start, parent.end, printRequire(subpath));
      } else {
        keep(library, name ?? '', `require('${source}')${name != null ? `.${name}` : ''}`);
      }
      return;
    }

    if (parent.type === 'VariableDeclarator' && parent.id.type === 'Identifier') {
      rewriteRequiredLibrary(library, parent, parents);
      return;
    }

    if (parent.type === 'VariableDeclarator' && parent.id.type === 'ObjectPattern') {
      rewriteRequiredFunctions(library, parent);
      return;
    }

    keep(library, '', `require('${source}')`);
  }

  /** Rewrites `const _ = require('lodash')`. */
  function rewriteRequiredLibrary(library: Library, declarator: AstNode, parents: AstNode[]): void {
    const [, declaration, statement] = parents;
    const binding = scopes.bindingOf(declarator.id)!;
    // The variable is seen from other modules, so it is a value no matter how this module uses it.
    const isExported = statement?.type === 'ExportNamedDeclaration';
    const usage = usageOf(binding, library, library.isLodash);

    if (usage.type === 'static' && !isExported) {
      const declarators: string[] = [];
      const names = new Map<string, string>();

      replaceUses(usage, library, name => {
        const subpath = library.find(name)!;
        let local = names.get(name);

        if (local == null) {
          local = createName(name);
          names.set(name, local);
          declarators.push(printRequiredName(subpath, local));
        }

        return local;
      });

      if (declarators.length > 0) {
        output.overwrite(declarator.start, declarator.end, declarators.join(', '));
      } else if (declaration.declarations.length === 1) {
        output.overwrite(declaration.start, declaration.end, ';');
      } else {
        output.overwrite(declarator.start, declarator.end, `${binding.name} = undefined`);
      }
      return;
    }

    if (library.isLodash && usage.type !== 'keep') {
      usesCompatObject = true;
      output.overwrite(declarator.init.start, declarator.init.end, `require('${COMPAT}').default`);
      return;
    }

    keepUsage(library, usage);
  }

  /** Rewrites `const { isEqual, get: read } = require('lodash')`. */
  function rewriteRequiredFunctions(library: Library, declarator: AstNode): void {
    const { properties } = declarator.id;
    const moved: string[] = [];
    const kept: string[] = [];

    for (const property of properties) {
      const name = property.type === 'Property' ? staticPropertyName(property) : null;

      // `...rest` and `[name]` read functions that are only known at runtime.
      if (name == null) {
        keep(library, '', `${textOf(declarator.id)} = require('${library.source}')`);
        return;
      }

      const subpath = library.find(name);

      if (subpath != null && property.value.type !== 'AssignmentPattern') {
        moved.push(printRequiredName(subpath, textOf(property.value)));
      } else {
        kept.push(textOf(property));
        keep(library, name);
      }
    }

    if (moved.length === 0) {
      return;
    }

    if (kept.length > 0) {
      moved.push(`{ ${kept.join(', ')} } = ${textOf(declarator.init)}`);
    }

    output.overwrite(declarator.start, declarator.end, moved.join(', '));
  }

  function usageOf(binding: Binding, library: Library, allowPlaceholders: boolean): Usage {
    return analyzeUsage(binding, {
      scopes,
      isMovable: name => library.find(name) != null,
      isExcluded: name => excludeFunctions.has(name),
      allowPlaceholders,
    });
  }

  function keepUsage(library: Library, usage: Usage): void {
    if (library.isLodash && usage.type === 'keep') {
      for (const reason of usage.reasons) {
        keptLodash.add(reason);
      }
    }
  }

  function replaceUses(
    { members, placeholders }: Extract<Usage, { type: 'static' }>,
    library: Library,
    localNameOf: (name: string) => string
  ): void {
    for (const { node, name } of members) {
      output.overwrite(node.start, node.end, localNameOf(name));
    }

    for (const { node, name } of placeholders) {
      output.overwrite(node.start, node.end, `${localNameOf(name)}.placeholder`);
    }
  }

  function createName(name: string): string {
    const base = `__esToolkit_${name}`;
    let candidate = base;

    for (let i = 1; scopes.usedNames.has(candidate); i++) {
      candidate = `${base}_${i}`;
    }
    scopes.usedNames.add(candidate);

    return candidate;
  }

  function textOf(node: AstNode): string {
    return code.slice(node.start, node.end);
  }
}

/** Reads the name that an import specifier imports. A namespace specifier has none. */
function importedName(specifier: AstNode): string {
  switch (specifier.type) {
    case 'ImportDefaultSpecifier':
      return 'default';
    case 'ImportSpecifier':
      return nameOf(specifier.imported);
    default:
      return '*';
  }
}

function findDeclarator(root: AstNode, identifier: AstNode): AstNode | null {
  for (const statement of root.body) {
    const declaration = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement;

    if (declaration?.type === 'VariableDeclaration') {
      for (const declarator of declaration.declarations) {
        if (declarator.id === identifier) {
          return declarator;
        }
      }
    }
  }

  return null;
}

function printRename(name: string, alias: string): string {
  return name === alias ? name : `${name} as ${alias}`;
}

function printImport({ path, imported }: Subpath, local: string): string {
  return imported === 'default'
    ? `import ${local} from '${path}';`
    : `import { ${printRename(imported, local)} } from '${path}';`;
}

function printRequire({ path, imported }: Subpath): string {
  return imported === 'default' ? `require('${path}')` : `require('${path}').${imported}`;
}

function printRequiredName(subpath: Subpath, local: string): string {
  const { path, imported } = subpath;

  return imported === 'default'
    ? `${local} = require('${path}')`
    : `{ ${imported === local ? imported : `${imported}: ${local}`} } = require('${path}')`;
}
