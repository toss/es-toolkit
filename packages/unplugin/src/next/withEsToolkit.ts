import type { NextConfig } from 'next';
import { createRequire } from 'node:module';
import path from 'node:path';
import { serializeOptions } from './utils/serializeOptions.ts';
import { IMPORT_HINT } from '../constants/patterns.ts';
import { esToolkit } from '../plugin/esToolkit.ts';
import type { Options } from '../types/Options.ts';

export type { Options } from '../types/Options.ts';

type NextConfigFunction<T> = (phase: string, context: { defaultConfig: NextConfig }) => T;

const SCRIPT_GLOB = '*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}';

/**
 * Wraps a Next.js config to replace Lodash with `es-toolkit/compat`. With
 * `transform.modularizeImports: true`, it also rewrites es-toolkit imports to per-function subpaths.
 *
 * It sets up both Turbopack and webpack, for `next build` and `next dev`. Turbopack needs Next.js 16 or later.
 *
 * @param nextConfig - The Next.js config, or a function that returns it.
 * @param options - The options of the plugin.
 * @returns The new config. If `nextConfig` is a function, it is also a function.
 *
 * @example
 * // next.config.mjs
 * import { withEsToolkit } from '@es-toolkit/unplugin/next';
 *
 * export default withEsToolkit({
 *   reactStrictMode: true,
 * });
 */
export function withEsToolkit(nextConfig?: NextConfig, options?: Options): NextConfig;
export function withEsToolkit(
  nextConfig: NextConfigFunction<NextConfig | Promise<NextConfig>>,
  options?: Options
): NextConfigFunction<Promise<NextConfig>>;
export function withEsToolkit(
  nextConfig: NextConfig | NextConfigFunction<NextConfig | Promise<NextConfig>> = {},
  options: Options = {}
): NextConfig | NextConfigFunction<Promise<NextConfig>> {
  if (typeof nextConfig === 'function') {
    return async (phase, context) => extendConfig(await nextConfig(phase, context), options);
  }

  return extendConfig(nextConfig, options);
}

function extendConfig(nextConfig: NextConfig, options: Options) {
  const config: NextConfig = {
    ...nextConfig,
    webpack(webpackConfig, context) {
      const result = nextConfig.webpack?.(webpackConfig, context) ?? webpackConfig;
      result.plugins.push(esToolkit.webpack(options));

      return result;
    },
  };

  // Next.js 15 fails when a rule has a `condition`.
  if (getNextMajorVersion() < 16) {
    if (process.env.TURBOPACK) {
      console.warn('[@es-toolkit/unplugin] Turbopack is supported in Next.js 16 or later. Nothing is replaced.');
    }

    return config;
  }

  const rules = nextConfig.turbopack?.rules ?? {};
  const rule = {
    loaders: [{ loader: path.join(import.meta.dirname, 'next-loader.mjs'), options: serializeOptions(options) as any }],
    // Without a condition, the loader runs on every file and slows down the build.
    condition: { content: IMPORT_HINT },
  };

  config.turbopack = {
    ...nextConfig.turbopack,
    rules: {
      ...rules,
      [SCRIPT_GLOB]: rules[SCRIPT_GLOB] == null ? rule : [rules[SCRIPT_GLOB], rule].flat(),
    },
  };

  return config;
}

function getNextMajorVersion() {
  try {
    const require = createRequire(path.join(process.cwd(), 'noop.js'));

    return Number.parseInt(require('next/package.json').version, 10);
  } catch {
    return Infinity;
  }
}
