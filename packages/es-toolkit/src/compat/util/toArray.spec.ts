import { describe, expect, it } from 'vitest';
import { toArray } from './toArray';

describe('toArray', () => {
  it('should convert objects to arrays', () => {
    expect(toArray({ a: 1, b: 2 })).toEqual([1, 2]);
  });

  it('should convert iterables to arrays', () => {
    if (Symbol && Symbol.iterator) {
      const object = { 0: 'a', length: 1 };
      expect(toArray(object)).toEqual(['a']);
    }
  });

  it('should convert non-array-like iterables to arrays', () => {
    const iterable = {
      *[Symbol.iterator]() {
        yield 1;
        yield 2;
      },
    };
    expect(toArray(iterable)).toEqual([1, 2]);
    expect(toArray(new Map([['a', 1]]).entries())).toEqual([['a', 1]]);
    expect(toArray(new Set([1, 2]).values())).toEqual([1, 2]);
  });

  it('should convert maps to arrays', () => {
    if (Map) {
      const map = new Map();
      map.set('a', 1);
      map.set('b', 2);
      expect(toArray(map)).toEqual([
        ['a', 1],
        ['b', 2],
      ]);
    }
  });

  it('should convert sets to arrays', () => {
    if (Set) {
      const set = new Set([1, 2, 3]);
      expect(toArray(set)).toEqual([1, 2, 3]);
    }
  });

  it('should convert strings to arrays', () => {
    expect(toArray('')).toEqual([]);
    expect(toArray('ab')).toEqual(['a', 'b']);
    expect(toArray(Object('ab'))).toEqual(['a', 'b']);
  });

  it('should split unicode strings into symbols', () => {
    expect(toArray('Ame\u0301lie')).toEqual(['A', 'm', 'e\u0301', 'l', 'i', 'e']);
    expect(toArray('a😀b')).toEqual(['a', '😀', 'b']);
    expect(toArray('👨‍👩‍👧🇰🇷')).toEqual(['👨‍👩‍👧', '🇰🇷']);
    expect(toArray('I ❤️ you')).toEqual(['I', ' ', '❤️', ' ', 'y', 'o', 'u']);
  });

  it('should convert nullish values to empty arrays', () => {
    expect(toArray(null)).toEqual([]);
    expect(toArray(undefined)).toEqual([]);
  });

  it('should convert non-iterable values to empty arrays', () => {
    expect(toArray(1)).toEqual([]);
    expect(toArray(true)).toEqual([]);
  });
});
