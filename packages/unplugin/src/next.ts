import type { NextConfig } from 'next';
import { createRequire } from 'node:module';
import path from 'node:path';
import { serializeOptions } from './core/serialize.ts';
import { IMPORT_HINT } from './core/transform.ts';
import type { Options } from './options.ts';
import { esToolkit } from './index.ts';

export type { Options } from './options.ts';

/** A config function of Next.js, which receives the phase, such as `phase-production-build`. */
type NextConfigFunction<T> = (phase: string, context: { defaultConfig: NextConfig }) => T;

type TurbopackRules = NonNullable<NonNullable<NextConfig['turbopack']>['rules']>;

const LOADER = path.join(import.meta.dirname, 'next-loader.mjs');
const SCRIPTS = '*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}';

/**
 * Wraps a Next.js config to replace Lodash with `es-toolkit/compat`, and to rewrite es-toolkit imports to per-function
 * subpaths.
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

function extendConfig(nextConfig: NextConfig, options: Options): NextConfig {
  const config: NextConfig = {
    ...nextConfig,
    webpack(webpackConfig, context) {
      const result = nextConfig.webpack?.(webpackConfig, context) ?? webpackConfig;
      result.plugins.push(esToolkit.webpack(options));

      return result;
    },
  };

  if (supportsTurbopackConditions()) {
    config.turbopack = {
      ...nextConfig.turbopack,
      rules: addRule(nextConfig.turbopack?.rules, options),
    };
  } else if (process.env.TURBOPACK) {
    console.warn('[@es-toolkit/unplugin] Turbopack is supported in Next.js 16 or later. Nothing is replaced.');
  }

  return config;
}

function addRule(rules: TurbopackRules = {}, options: Options): TurbopackRules {
  const rule = {
    loaders: [{ loader: LOADER, options: serializeOptions(options) }],
    // Without a condition, the loader would run on every file, and make the build noticeably slower.
    condition: { content: IMPORT_HINT },
  };
  const existing = rules[SCRIPTS];

  return {
    ...rules,
    [SCRIPTS]: existing == null ? rule : [...(Array.isArray(existing) ? existing : [existing]), rule],
  };
}

/** Next.js 15 and earlier do not know `condition`, and fail when they see it. */
function supportsTurbopackConditions(): boolean {
  try {
    const require = createRequire(path.join(process.cwd(), 'noop.js'));
    const { version } = require('next/package.json') as { version: string };

    return Number.parseInt(version, 10) >= 16;
  } catch {
    // Next.js is running this file, so it is installed somewhere. Assume that it is recent.
    return true;
  }
}
