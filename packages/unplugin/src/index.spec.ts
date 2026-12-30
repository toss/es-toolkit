import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import packageJson from '@es-toolkit/unplugin/package.json' with { type: 'json' };

const ENTRIES = Object.keys(packageJson.exports).filter(entry => entry !== './package.json');

const EXPECTED = {
  '.': 'object',
  './vite': 'function',
  './rollup': 'function',
  './rolldown': 'function',
  './webpack': 'function',
  './rspack': 'function',
  './rsbuild': 'function',
  './esbuild': 'function',
  './bun': 'function',
  './farm': 'function',
  './next': 'function',
};

describe('entry points', () => {
  it('should be importable', () => {
    const code = `
      const result = {};
      for (const entry of ${JSON.stringify(ENTRIES)}) {
        const module = await import('@es-toolkit/unplugin' + entry.slice(1));
        result[entry] = typeof (module.withEsToolkit ?? module.default);
      }
      console.log(JSON.stringify(result));
    `;

    const stdout = execFileSync(process.execPath, ['--input-type=module', '--eval', code], {
      cwd: import.meta.dirname,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    expect(JSON.parse(stdout)).toEqual(EXPECTED);
  });

  it('should be requirable, because config files may be CommonJS', () => {
    const code = `
      const result = {};
      for (const entry of ${JSON.stringify(ENTRIES)}) {
        const module = require('@es-toolkit/unplugin' + entry.slice(1));
        result[entry] = typeof (module.withEsToolkit ?? module.default);
      }
      console.log(JSON.stringify(result));
    `;

    const stdout = execFileSync(process.execPath, ['--input-type=commonjs', '--eval', code], {
      cwd: import.meta.dirname,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    expect(JSON.parse(stdout)).toEqual(EXPECTED);
  });
});
