import { describe, expect, expectTypeOf, it } from 'vitest';
import { upperFirst } from './upperFirst';
import { map } from '../array/map';
import { stubString } from '../util/stubString';

describe('upperFirst', () => {
  it('should uppercase only the first character', () => {
    expect(upperFirst('fred')).toBe('Fred');
    expect(upperFirst('Fred')).toBe('Fred');
    expect(upperFirst('FRED')).toBe('FRED');
  });

  it('should return an empty string for empty values', () => {
    // eslint-disable-next-line no-sparse-arrays
    const values = [, null, undefined, ''];
    const expected = map(values, stubString);

    const actual = map(values, (value, index) => (index ? upperFirst(value as any) : upperFirst()));

    expect(actual).toEqual(expected);
  });

  it('should convert only the first UTF-16 code unit', () => {
    expect(upperFirst('𐐨Ab𐐨')).toBe('𐐨Ab𐐨');
    expect(upperFirst('\uD800Ab')).toBe('\uD800Ab');
    expect(upperFirst('\uDC00Ab')).toBe('\uDC00Ab');
    expect(upperFirst('a\u0301Ab')).toBe('A\u0301Ab');
    expect(upperFirst('ßAb')).toBe('SSAb');
  });

  it('should preserve literal return types', () => {
    expectTypeOf(upperFirst('')).toEqualTypeOf<''>();
    expectTypeOf(upperFirst('𐐨Ab𐐨')).toEqualTypeOf<'𐐨Ab𐐨'>();
    expectTypeOf(upperFirst('\uD800Ab')).toEqualTypeOf<'\uD800Ab'>();
    expectTypeOf(upperFirst('\uDC00Ab')).toEqualTypeOf<'\uDC00Ab'>();
    expectTypeOf(upperFirst('a\u0301Ab')).toEqualTypeOf<'A\u0301Ab'>();
    expectTypeOf(upperFirst('ßAb')).toEqualTypeOf<'SSAb'>();
  });
});
