import { describe, expect, it } from 'vitest';
import { applyTransformers } from './applyTransformers.ts';
import { createLodashTransformer } from '../lodash/createLodashTransformer.ts';
import { createSubpathTransformer } from '../subpath/createSubpathTransformer.ts';

describe('applyTransformers', () => {
  it('should apply every transformer', () => {
    const code = `import { chunk } from 'es-toolkit';\nimport { map } from 'lodash';`;

    const output = applyTransformers([createSubpathTransformer(), createLodashTransformer()], {
      id: '/app/main.js',
      code,
    });

    expect(output?.code).toBe(
      `import { chunk } from 'es-toolkit/array/chunk';\nimport map from 'es-toolkit/compat/map';`
    );
  });

  it('should only apply the transformers that it takes', () => {
    const code = `import { chunk } from 'es-toolkit';\nimport { map } from 'lodash';`;

    expect(applyTransformers([createLodashTransformer()], { id: '/app/main.js', code })?.code).toBe(
      `import { chunk } from 'es-toolkit';\nimport map from 'es-toolkit/compat/map';`
    );
    expect(applyTransformers([createSubpathTransformer()], { id: '/app/main.js', code })?.code).toBe(
      `import { chunk } from 'es-toolkit/array/chunk';\nimport { map } from 'lodash';`
    );
  });

  it('should return a source map to the original code', () => {
    const code = `import { chunk } from 'es-toolkit';\nimport { map } from 'lodash';`;

    const output = applyTransformers([createSubpathTransformer(), createLodashTransformer()], {
      id: '/app/main.js',
      code,
    });

    expect(output?.map.sources).toEqual(['/app/main.js']);
    expect(output?.map.sourcesContent).toEqual([code]);
    expect(output?.map.toString()).toContain('"mappings":"AAAA');
  });

  it('should return `null` when nothing changed', () => {
    expect(applyTransformers([createSubpathTransformer()], { id: '/app/main.js', code: `foo();` })).toBeNull();
  });
});
