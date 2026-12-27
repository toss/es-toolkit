import type { FilePattern } from './FilePattern.ts';

/**
 * Options for `@es-toolkit/unplugin`.
 */
export interface Options {
  /**
   * How the code is changed.
   */
  transform?: {
    /**
     * Whether to replace `lodash`, `lodash-es`, and `lodash.*` with `es-toolkit/compat`.
     *
     * @default true
     */
    replaceLodash?: boolean;

    /**
     * Whether to rewrite imports from `es-toolkit`, its categories such as `es-toolkit/array`, and `es-toolkit/compat`
     * to per-function subpaths. Packages that have their own version of `es-toolkit` are not changed.
     *
     * @default false
     */
    modularizeImports?: boolean;
  };

  /**
   * Where the plugin applies.
   */
  include?: {
    /**
     * Files to transform. By default, all files are included, and so are the ones in `node_modules`.
     */
    files?: readonly FilePattern[];
  };

  /**
   * Where the plugin does not apply. It takes precedence over `include`.
   */
  exclude?: {
    /**
     * Files that are not transformed, such as `[/node_modules\/some-package/, 'src/legacy/**']`.
     */
    files?: readonly FilePattern[];

    /**
     * Functions whose imports stay as they are, such as `['cloneDeep']`.
     */
    functionNames?: readonly string[];
  };

  /**
   * What to report in the build.
   */
  checks?: {
    /**
     * What to do when some code still needs Lodash, because `es-toolkit/compat` does not support it.
     *
     * - `'warn'`: list the code at the end of the build.
     * - `'error'`: fail the build. Use it to make sure that Lodash is gone from the bundle.
     * - `'ignore'`: do nothing.
     *
     * @default 'warn'
     */
    unsupportedLodash?: 'warn' | 'error' | 'ignore';
  };
}
