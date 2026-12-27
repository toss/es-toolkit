import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { readManifest } from './readManifest.ts';

describe('readManifest', () => {
  it('should throw when the files are not laid out as expected', () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'es-toolkit-'));

    fs.mkdirSync(path.join(directory, 'dist/compat'), { recursive: true });
    fs.writeFileSync(path.join(directory, 'package.json'), JSON.stringify({ exports: {} }));
    fs.writeFileSync(path.join(directory, 'dist/index.mjs'), `export * from './chunk-abc.mjs';`);
    fs.writeFileSync(path.join(directory, 'dist/compat/index.mjs'), '');

    expect(() => readManifest(directory)).toThrow('Could not find the functions of es-toolkit in');

    fs.rmSync(directory, { recursive: true });
  });
});
