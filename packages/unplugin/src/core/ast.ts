import { parseSync } from 'oxc-parser';

/**
 * A node of the ESTree-compatible AST that `oxc-parser` returns.
 *
 * The transformer walks code in many shapes, so nodes are read by key instead of through the full union of node types.
 */
export interface AstNode {
  type: string;
  start: number;
  end: number;
  // eslint-disable-next-line typescript/no-explicit-any
  [key: string]: any;
}

const JAVASCRIPT = /\.[cm]?jsx?$/;
const TYPESCRIPT = /\.[cm]?ts$/;

/**
 * Removes the query and the hash that bundlers append to a module id.
 */
export function cleanId(id: string): string {
  return id.replace(/[?#].*$/, '').replaceAll('\\', '/');
}

/**
 * Checks whether a module is a JavaScript or TypeScript file, and not a file that is compiled to one.
 */
export function isScript(id: string): boolean {
  return /\.[cm]?[jt]sx?$/.test(cleanId(id));
}

/**
 * Parses the code of a module.
 *
 * JavaScript files are always parsed with JSX enabled, because many projects write JSX in `.js` files.
 * Files that are neither JavaScript nor TypeScript, such as compiled `.vue` files, are tried in turn.
 *
 * @param code - The code of the module.
 * @param id - The id of the module, which decides the language.
 * @returns The program, or `null` if the code could not be parsed.
 */
export function parseModule(code: string, id: string): { program: AstNode; isTypeScript: boolean } | null {
  const file = cleanId(id);
  const langs: Array<'jsx' | 'ts' | 'tsx'> = JAVASCRIPT.test(file)
    ? ['jsx']
    : TYPESCRIPT.test(file)
      ? ['ts']
      : file.endsWith('.tsx')
        ? ['tsx']
        : ['jsx', 'tsx', 'ts'];

  for (const lang of langs) {
    // CommonJS files may use `return` at the top level, which only the `commonjs` source type accepts.
    for (const sourceType of ['unambiguous', 'commonjs'] as const) {
      const { program, errors } = parseSync(file, code, { lang, sourceType, preserveParens: false });

      if (errors.length === 0) {
        return { program: program as unknown as AstNode, isTypeScript: lang !== 'jsx' };
      }
    }
  }

  return null;
}

/**
 * Checks whether a value read from the AST is a node.
 */
export function isNode(value: unknown): value is AstNode {
  return typeof value === 'object' && value !== null && typeof (value as AstNode).type === 'string';
}

/**
 * Reads the name of an identifier or a string literal used as a name, as in `import { 'a-b' as c }`.
 */
export function nameOf(node: AstNode): string {
  return node.type === 'Literal' ? String(node.value) : node.name;
}

/**
 * Reads the property name of a member expression such as `_.isEqual` or `_['isEqual']`.
 *
 * @returns The name, or `null` if it is only known at runtime.
 */
export function staticMemberName(member: AstNode): string | null {
  if (!member.computed) {
    return member.property.type === 'Identifier' ? member.property.name : null;
  }

  return staticString(member.property);
}

/**
 * Reads a string literal or a template literal without expressions.
 */
export function staticString(node: AstNode | null | undefined): string | null {
  if (node?.type === 'Literal' && typeof node.value === 'string') {
    return node.value;
  }

  if (node?.type === 'TemplateLiteral' && node.expressions.length === 0) {
    return node.quasis[0].value.cooked;
  }

  return null;
}
