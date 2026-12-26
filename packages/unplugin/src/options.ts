/**
 * Matches files by a RegExp or a glob. A relative glob starts from the current directory.
 */
export type FilePattern = string | RegExp;

/**
 * Options for `@es-toolkit/unplugin`.
 */
export interface Options {
  /**
   * Whether to rewrite imports from `es-toolkit`, its categories such as `es-toolkit/array`, and `es-toolkit/compat` to
   * per-function subpaths. It only applies to your own code, not to `node_modules`.
   *
   * @default true
   */
  subpathImports?: boolean;

  /**
   * Files where Lodash is replaced. By default, all files are included, and so are the ones in `node_modules`.
   * It does not affect `subpathImports`.
   */
  include?: FilePattern | readonly FilePattern[];

  /**
   * Files where Lodash is not replaced. It takes precedence over `include`, and does not affect `subpathImports`.
   */
  exclude?: FilePattern | readonly FilePattern[];

  /**
   * Lodash functions that should not be replaced, such as `['cloneDeep']`.
   *
   * @default []
   */
  excludeFunctions?: readonly string[];

  /**
   * What to do when some code still needs Lodash, because `es-toolkit/compat` does not support it.
   *
   * - `'warn'`: list the code at the end of the build.
   * - `'error'`: fail the build. Use it to make sure that Lodash is gone from the bundle.
   * - `'ignore'`: do nothing.
   *
   * @default 'warn'
   */
  onUnsupported?: 'warn' | 'error' | 'ignore';
}
