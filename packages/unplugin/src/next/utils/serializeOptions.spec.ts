import { describe, expect, it } from 'vitest';
import { deserializeOptions } from './deserializeOptions.ts';
import { serializeOptions } from './serializeOptions.ts';
import type { Options } from '../../types/Options.ts';

describe('serializeOptions', () => {
  it('should return options that survive JSON', () => {
    const options: Options = {
      subpathImports: false,
      include: ['src/**', /a\/b/i],
      exclude: /node_modules/,
      excludeFunctions: ['map'],
      onUnsupported: 'error',
    };

    const restored = deserializeOptions(JSON.parse(JSON.stringify(serializeOptions(options))));

    expect(restored).toEqual({ ...options, exclude: [/node_modules/] });
  });

  it('should return an empty object without options', () => {
    expect(serializeOptions({})).toEqual({});
  });
});
