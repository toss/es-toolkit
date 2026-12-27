import type { FilePattern } from './FilePattern.ts';

/**
 * Options for `@es-toolkit/unplugin`.
 */
export interface Options {
  /**
   * How the code is changed. Each one takes `true`, `false`, or an object that says where it applies.
   */
  transform?: {
    /**
     * Whether to replace `lodash`, `lodash-es`, and `lodash.*` with `es-toolkit/compat`.
     *
     * It applies to all files, and so to the ones in `node_modules`. Packages that have their own version of
     * `es-toolkit` are not changed, and are reported as code that still needs Lodash.
     *
     * @default true
     */
    replaceLodash?:
      | boolean
      | {
          include?: {
            /**
             * Files to replace Lodash in. By default, all files are included, and so are the ones in `node_modules`.
             */
            files?: readonly FilePattern[];
          };
          exclude?: {
            /**
             * Files that keep Lodash, such as `[/node_modules\/some-package/, 'src/legacy/**']`. It takes precedence
             * over `include.files`.
             */
            files?: readonly FilePattern[];

            /**
             * Functions that stay in Lodash, such as `['cloneDeep']`.
             */
            functionNames?: readonly string[];
          };
        };

    /**
     * Whether to rewrite imports from `es-toolkit`, its categories such as `es-toolkit/array`, and `es-toolkit/compat`
     * to per-function subpaths.
     *
     * It applies to your code, and not to `node_modules`. Packages that have their own version of `es-toolkit` are
     * never changed.
     *
     * @default false
     */
    modularizeImports?:
      | boolean
      | {
          include?: {
            /**
             * Files to rewrite the imports in. By default, all files are included.
             */
            files?: readonly FilePattern[];
          };
          exclude?: {
            /**
             * Files whose imports stay as they are. It takes precedence over `include.files`. Pass `[]` to also
             * rewrite the imports in `node_modules`.
             *
             * @default [/\/node_modules\//]
             */
            files?: readonly FilePattern[];

            /**
             * Functions whose imports stay as they are, such as `['cloneDeep']`.
             */
            functionNames?: readonly string[];
          };
        };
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
