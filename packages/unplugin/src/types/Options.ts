import type { FilePattern } from './FilePattern.ts';

/**
 * Options for `@es-toolkit/unplugin`.
 */
export interface Options {
  /**
   * Whether to rewrite imports from `es-toolkit`, its categories such as `es-toolkit/array`, and `es-toolkit/compat` to
   * per-function subpaths. It only applies to your own code, not to `node_modules`.
   *
   * @default false
   */
  subpathImports?: boolean;

  /**
   * Where Lodash is replaced. It does not affect `subpathImports`.
   */
  include?: {
    /**
     * Files where Lodash is replaced. By default, all files are included, and so are the ones in `node_modules`.
     */
    files?: readonly FilePattern[];
  };

  /**
   * Where Lodash is not replaced. It takes precedence over `include`, and does not affect `subpathImports`.
   */
  exclude?: {
    /**
     * Files where Lodash is not replaced, such as `[/node_modules\/some-package/, 'src/legacy/**']`.
     */
    files?: readonly FilePattern[];

    /**
     * Lodash functions that should not be replaced, such as `['cloneDeep']`.
     */
    functionNames?: readonly string[];
  };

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
