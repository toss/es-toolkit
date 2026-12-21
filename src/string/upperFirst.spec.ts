import { describe, expect, it } from 'vitest';
import { upperFirst } from './upperFirst';

describe('upperFirst', () => {
  it('should change first character of lower case to upper case', () => {
    expect(upperFirst('fred')).toEqual('Fred');
  });

  it('should keep first character of upper case unaltered', () => {
    expect(upperFirst('Fred')).toEqual('Fred');
  });

  it('should keep first character of all upper case unaltered', () => {
    expect(upperFirst('FRED')).toEqual('FRED');
  });

  it('should work with an empty string', () => {
    expect(upperFirst('')).toEqual('');
  });

  it('should keep white space and not alter string', () => {
    expect(upperFirst('  fred')).toEqual('  fred');
  });

  it('should convert only the first code point', () => {
    expect(upperFirst('𐐨Ab𐐨')).toBe('𐐀Ab𐐨');
    expect(upperFirst('\uD800Ab')).toBe('\uD800Ab');
    expect(upperFirst('\uDC00Ab')).toBe('\uDC00Ab');
    expect(upperFirst('a\u0301Ab')).toBe('A\u0301Ab');
    expect(upperFirst('ßAb')).toBe('SSAb');
  });
});
