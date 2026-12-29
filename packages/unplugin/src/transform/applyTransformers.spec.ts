import { describe, expect, it } from 'vitest';
import { applyTransformers } from './applyTransformers.ts';
import { createLodashTransformer } from '../lodash/createLodashTransformer.ts';
import { createSubpathTransformer } from '../subpath/createSubpathTransformer.ts';

describe('applyTransformers', () => {
  it('should apply every transformer', () => {
    const transformers = [createSubpathTransformer(), createLodashTransformer()];
    const code = `import { chunk } from 'es-toolkit';\nimport { map } from 'lodash';`;

    const output = applyTransformers(transformers, { id: '/app/main.js', code });

    expect(output?.code).toBe(
      `import { chunk } from 'es-toolkit/array/chunk';\nimport map from 'es-toolkit/compat/map';`
    );
  });

  it('should leave es-toolkit alone without the subpath transformer', () => {
    const transformers = [createLodashTransformer()];
    const code = `import { chunk } from 'es-toolkit';\nimport { map } from 'lodash';`;

    const output = applyTransformers(transformers, { id: '/app/main.js', code });

    expect(output?.code).toBe(`import { chunk } from 'es-toolkit';\nimport map from 'es-toolkit/compat/map';`);
  });

  it('should leave Lodash alone without the Lodash transformer', () => {
    const transformers = [createSubpathTransformer()];
    const code = `import { chunk } from 'es-toolkit';\nimport { map } from 'lodash';`;

    const output = applyTransformers(transformers, { id: '/app/main.js', code });

    expect(output?.code).toBe(`import { chunk } from 'es-toolkit/array/chunk';\nimport { map } from 'lodash';`);
  });

  it('should return a source map to the original code', () => {
    const transformers = [createSubpathTransformer(), createLodashTransformer()];
    const code = `import { chunk } from 'es-toolkit';\nimport { map } from 'lodash';`;

    const output = applyTransformers(transformers, { id: '/app/main.js', code });

    expect(output?.map.sources).toEqual(['/app/main.js']);
    expect(output?.map.sourcesContent).toEqual([code]);
    expect(output?.map.toString()).toContain('"mappings":"AAAA');
  });

  it('should return `null` when nothing changed', () => {
    const transformers = [createSubpathTransformer()];

    const output = applyTransformers(transformers, { id: '/app/main.js', code: `foo();` });

    expect(output).toBeNull();
  });
});
