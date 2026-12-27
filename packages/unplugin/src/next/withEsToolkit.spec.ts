import { describe, expect, it } from 'vitest';
import type { NextConfig } from 'next';
import { withEsToolkit } from './withEsToolkit.ts';

const SCRIPTS = '*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}';
const rule = {
  loaders: [{ loader: expect.stringMatching(/next-loader\.mjs$/), options: {} }],
  condition: { content: expect.any(RegExp) },
};

describe('withEsToolkit', () => {
  it('should keep the config, and add a rule for Turbopack', () => {
    const config = withEsToolkit({ reactStrictMode: true, turbopack: { root: '/app', rules: { '*.svg': ['svg'] } } });

    expect(config.reactStrictMode).toBe(true);
    expect(config.turbopack).toEqual({ root: '/app', rules: { '*.svg': ['svg'], [SCRIPTS]: rule } });
  });

  it('should add the rule after the rule of the user for the same files', () => {
    const existing = { loaders: ['a'] };

    const config = withEsToolkit({ turbopack: { rules: { [SCRIPTS]: existing } } });

    expect(config.turbopack?.rules?.[SCRIPTS]).toEqual([existing, rule]);
  });

  it('should add the rule after the list of rules of the user for the same files', () => {
    const existing = { loaders: ['a'] };

    const config = withEsToolkit({ turbopack: { rules: { [SCRIPTS]: ['a', existing] } } });

    expect(config.turbopack?.rules?.[SCRIPTS]).toEqual(['a', existing, rule]);
  });

  it('should add the webpack plugin to the result of the `webpack` function', () => {
    const { webpack } = withEsToolkit({ webpack: config => ({ ...config, name: 'user' }) });

    const result = webpack!({ plugins: ['a'] }, {} as never);

    expect(result.name).toBe('user');
    expect(result.plugins).toEqual(['a', { apply: expect.any(Function) }]);
  });

  it('should add the webpack plugin without a `webpack` function', () => {
    const { webpack } = withEsToolkit();

    const result = webpack!({ plugins: [] }, {} as never);

    expect(result.plugins).toHaveLength(1);
  });

  it('should wrap a function', async () => {
    const wrapped = withEsToolkit(async (phase: string): Promise<NextConfig> => ({ basePath: `/${phase}` }));
    const config = await wrapped('build', { defaultConfig: {} });

    expect(config.basePath).toBe('/build');
    expect(config.turbopack?.rules).toEqual({ [SCRIPTS]: rule });
  });
});
