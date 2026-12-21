import { describe, expect, expectTypeOf, it } from 'vitest';
import { lowerFirst } from './lowerFirst';
import { map } from '../array/map';
import { stubString } from '../util/stubString';

describe('lowerFirst', () => {
  it('should lowercase only the first character', () => {
    expect(lowerFirst('fred')).toBe('fred');
    expect(lowerFirst('Fred')).toBe('fred');
    expect(lowerFirst('FRED')).toBe('fRED');
  });

  it('should return an empty string for empty values', () => {
    // eslint-disable-next-line no-sparse-arrays
    const values = [, null, undefined, ''];
    const expected = map(values, stubString);

    const actual = map(values, (value, index) => (index ? lowerFirst(value as any) : lowerFirst()));

    expect(actual).toEqual(expected);
  });

  it('should convert only the first UTF-16 code unit', () => {
    expect(lowerFirst('𐐀Ab𐐀')).toBe('𐐀Ab𐐀');
    expect(lowerFirst('\uD800Ab')).toBe('\uD800Ab');
    expect(lowerFirst('\uDC00Ab')).toBe('\uDC00Ab');
    expect(lowerFirst('A\u0301Ab')).toBe('a\u0301Ab');
    expect(lowerFirst('İAb')).toBe('i\u0307Ab');
  });

  it('should preserve literal return types', () => {
    expectTypeOf(lowerFirst('')).toEqualTypeOf<''>();
    expectTypeOf(lowerFirst('𐐀Ab𐐀')).toEqualTypeOf<'𐐀Ab𐐀'>();
    expectTypeOf(lowerFirst('\uD800Ab')).toEqualTypeOf<'\uD800Ab'>();
    expectTypeOf(lowerFirst('\uDC00Ab')).toEqualTypeOf<'\uDC00Ab'>();
    expectTypeOf(lowerFirst('A\u0301Ab')).toEqualTypeOf<'a\u0301Ab'>();
    expectTypeOf(lowerFirst('İAb')).toEqualTypeOf<'i\u0307Ab'>();
  });
});
