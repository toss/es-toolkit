import { describe, expect, it } from 'vitest';
import { deserializeOptions } from './deserializeOptions.ts';
import { serializeOptions } from './serializeOptions.ts';
import type { Options } from '../../types/Options.ts';

describe('serializeOptions', () => {
  it('should return options that survive JSON', () => {
    const options: Options = {
      transform: {
        replaceLodash: { include: { files: ['src/**', /a\/b/i] }, exclude: { functionNames: ['map'] } },
        modularizeImports: { exclude: { files: [/node_modules/] } },
      },
      checks: { unsupportedLodash: 'error' },
    };

    const restored = deserializeOptions(JSON.parse(JSON.stringify(serializeOptions(options))));

    expect(restored).toEqual(options);
  });

  it('should return an empty object without options', () => {
    expect(serializeOptions({})).toEqual({});
  });
});
