import { describe, expect, it } from 'vitest';
import { Fixture } from '@fixture-kit/core';
import { getPackageDirectory } from './getPackageDirectory.ts';
import { readManifest } from './readManifest.ts';
import { readPrebuiltManifest } from './readPrebuiltManifest.ts';

describe('readPrebuiltManifest', () => {
  it('should be the same as the manifest that is read from the index files', () => {
    const packageDirectory = getPackageDirectory();

    const manifest = readPrebuiltManifest(packageDirectory);

    expect(manifest).toEqual(readManifest(packageDirectory));
  });

  it('should return null when es-toolkit does not have the file', async () => {
    await using fixture = await Fixture.create({ 'package.json': '{}', dist: { 'index.mjs': '' } });

    const manifest = readPrebuiltManifest(fixture.root);

    expect(manifest).toBeNull();
  });
});
