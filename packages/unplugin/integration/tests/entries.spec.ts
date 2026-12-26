import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import packageJson from '@es-toolkit/unplugin/package.json' with { type: 'json' };

const ROOT = path.resolve(import.meta.dirname, '..');
const ENTRIES = Object.keys(packageJson.exports).filter(entry => entry !== './package.json');

/** Runs code in Node.js from a directory where the package is installed. */
function evaluate(type: 'module' | 'commonjs', code: string): unknown {
  const stdout = execFileSync(process.execPath, [`--input-type=${type}`, '--eval', code], {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  return JSON.parse(stdout);
}

const expected = {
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

describe('the entry points of the installed package', () => {
  it('can be imported', () => {
    const code = `
      const result = {};
      for (const entry of ${JSON.stringify(ENTRIES)}) {
        const module = await import('@es-toolkit/unplugin' + entry.slice(1));
        result[entry] = typeof (module.withEsToolkit ?? module.default);
      }
      console.log(JSON.stringify(result));
    `;

    expect(evaluate('module', code)).toEqual(expected);
  });

  it('can be required, because config files may be CommonJS', () => {
    const code = `
      const result = {};
      for (const entry of ${JSON.stringify(ENTRIES)}) {
        const module = require('@es-toolkit/unplugin' + entry.slice(1));
        result[entry] = typeof (module.withEsToolkit ?? module.default);
      }
      console.log(JSON.stringify(result));
    `;

    expect(evaluate('commonjs', code)).toEqual(expected);
  });
});
