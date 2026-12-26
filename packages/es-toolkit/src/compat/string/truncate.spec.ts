import { describe, expect, it } from 'vitest';
import { truncate } from './truncate.ts';
import { forEach } from '../array/forEach.ts';
import { map } from '../array/map.ts';
import { constant } from '../util/constant.ts';

describe('truncate', () => {
  const string = 'hi-diddly-ho there, neighborino';

  it('should use a default `length` of `30`', () => {
    expect(truncate(string)).toBe('hi-diddly-ho there, neighbo...');
  });

  it('should not truncate if `string` is <= `length`', () => {
    expect(truncate(string, { length: string.length })).toBe(string);
    expect(truncate(string, { length: string.length + 2 })).toBe(string);
  });

  it('should truncate string the given length', () => {
    expect(truncate(string, { length: 24 })).toBe('hi-diddly-ho there, n...');
  });

  it('should support a `omission` option', () => {
    expect(truncate(string, { omission: ' [...]' })).toBe('hi-diddly-ho there, neig [...]');
  });

  it('should coerce nullish `omission` values to strings', () => {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    expect(truncate(string, { omission: null })).toBe('hi-diddly-ho there, neighbnull');
    expect(truncate(string, { omission: undefined })).toBe('hi-diddly-ho there, nundefined');
  });

  it('should support a `length` option', () => {
    expect(truncate(string, { length: 4 })).toBe('h...');
  });

  it('should support a `separator` option', () => {
    expect(truncate(string, { length: 24, separator: ' ' })).toBe('hi-diddly-ho there,...');
    expect(truncate(string, { length: 24, separator: /,? +/ })).toBe('hi-diddly-ho there...');
    expect(truncate(string, { length: 24, separator: /,? +/g })).toBe('hi-diddly-ho there...');
  });

  it('should keep the truncated string when a separator starts at the truncation boundary', () => {
    expect(truncate('hello world remainder', { length: 14, separator: /,? +/ })).toBe('hello world...');
    expect(truncate('a-bc-d', { length: 4, omission: '', separator: '-' })).toBe('a-bc');
    expect(truncate('a bc d', { length: 4, omission: '', separator: / / })).toBe('a bc');
    expect(truncate('a bc d', { length: 4, omission: '', separator: / /g })).toBe('a bc');
    expect(truncate('a--bc--d', { length: 5, omission: '', separator: '--' })).toBe('a--bc');
    expect(truncate('🤓 ab cd', { length: 4, omission: '', separator: ' ' })).toBe('🤓 ab');
  });

  it('should truncate to the omission when the last separator is at the start of the string', () => {
    expect(truncate('-abcdef', { length: 5, separator: '-' })).toBe('...');
    expect(truncate(' abcdef', { length: 5, separator: / / })).toBe('...');
    expect(truncate(' abcdef', { length: 5, separator: /,? +/ })).toBe('...');
  });

  it('should advance past empty separator matches without changing `lastIndex`', () => {
    const global = /(?=🤓|b)/g;
    global.lastIndex = 1;
    expect(truncate('🤓ab cde', { length: 4, omission: '', separator: global })).toBe('🤓a');
    expect(global.lastIndex).toBe(1);

    const unicode = /(?=🤓|b)/gu;
    unicode.lastIndex = 1;
    expect(truncate('🤓ab cde', { length: 4, omission: '', separator: unicode })).toBe('🤓a');
    expect(unicode.lastIndex).toBe(1);

    const unicodeSets = new RegExp('(?=🤓|b)', 'gv');
    unicodeSets.lastIndex = 1;
    expect(truncate('🤓ab cde', { length: 4, omission: '', separator: unicodeSets })).toBe('🤓a');
    expect(unicodeSets.lastIndex).toBe(1);
  });

  it('should treat negative `length` as `0`', () => {
    forEach([0, -2], length => {
      expect(truncate(string, { length: length })).toBe('...');
    });
  });

  it('should distinguish an omitted `length` from an explicit `undefined` length', () => {
    expect(truncate('abcdef')).toBe('abcdef');
    expect(truncate('abcdef', { length: undefined })).toBe('...');
    expect(truncate('', { length: undefined })).toBe('');
  });

  it('should coerce `length` to an integer', () => {
    forEach(['', NaN, 4.6, '4'], (length, index) => {
      const actual = index > 1 ? 'h...' : '...';
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-expect-error
      expect(truncate(string, { length: { valueOf: constant(length) } })).toBe(actual);
    });
  });

  it('should coerce `string` to a string', () => {
    expect(truncate(Object(string), { length: 4 })).toBe('h...');
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    expect(truncate({ toString: constant(string) }, { length: 5 })).toBe('hi...');
  });

  it('should work as an iteratee for methods like `_.map`', () => {
    const actual = map([string, string, string], truncate);
    const truncated = 'hi-diddly-ho there, neighbo...';

    expect(actual).toEqual([truncated, truncated, truncated]);
  });

  const test = 'hi-diddly-ho there, neighborino';
  const strAsciiLong = test.padEnd(500, 'A').padEnd(1000, '5').padEnd(1500, ' ').padEnd(2000, ', ');

  it('should truncate to the default 30 characters', () => {
    expect(truncate(strAsciiLong, { length: 150 })).toEqual(
      'hi-diddly-ho there, neighborinoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA...'
    );
  });

  it('should truncate to 24 characters and remove trailing characters including the last space', () => {
    expect(truncate(test, { length: 24, separator: ' ' })).toEqual('hi-diddly-ho there,...');
  });

  it('should truncate to 24 characters and remove trailing characters including the last comma using regex separator', () => {
    expect(truncate(test, { length: 24, separator: /,? +/ })).toEqual('hi-diddly-ho there...');
  });

  it('should handle using a regex separator with already existing "u" flag', () => {
    expect(truncate(test, { length: 24, separator: /,? +/u })).toEqual('hi-diddly-ho there...');
  });

  it('should truncate to 30 characters using " [...]" as the omission string', () => {
    expect(truncate(test, { omission: ' [...]' })).toEqual('hi-diddly-ho there, neig [...]');
  });

  it('should return the input string if string is <= length', () => {
    expect(truncate('ABC', { length: 3 })).toEqual('ABC');
  });

  it('should return the omission string if string is longer than length and shorter than the omission string', () => {
    expect(truncate('ABC', { length: 2 })).toEqual('...');
  });

  it('should count unicode characters as a single character instead of string.length', () => {
    expect(truncate('¥§✈✉🤓', { length: 5 })).toEqual('¥§✈✉🤓');
  });

  it('should truncate unicode characters correctly', () => {
    expect(truncate('¥§✈✉🤓', { length: 4, omission: '…' })).toEqual('¥§✈…');
  });

  it('should count an emoji sequence as a single character like Lodash', () => {
    expect(truncate('👨‍👩‍👧 family photos from 🇰🇷', { length: 12 })).toEqual('👨‍👩‍👧 family ...');
    expect(truncate('👨‍👩‍👧 가족 🇰🇷 국기 👍🏽 좋아요', { length: 8, separator: ' ' })).toEqual('👨‍👩‍👧 가족...');
  });

  it('should not cut an emoji sequence in half', () => {
    expect(truncate('📅 Weekly sync 👨‍👩‍👧‍👦 notes', { length: 16, omission: '…' })).toEqual('📅 Weekly sync 👨‍👩‍👧‍👦…');
  });

  it('should count an emoji sequence in `omission` as a single character', () => {
    expect(truncate('Sprint 👍🏽 review notes', { length: 10, omission: '👨‍👩‍👧' })).toEqual('Sprint 👍🏽 👨‍👩‍👧');
  });

  it('should handle null and undefined strings', () => {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    expect(truncate(null)).toBe('');
    expect(truncate(undefined)).toBe('');
  });

  it('should return base string with omission when separator is not found in truncated string', () => {
    expect(truncate('hello world test', { length: 10, separator: 'xyz' })).toEqual('hello w...');
  });

  it('should support string separators containing RegExp special characters', () => {
    expect(truncate('hello world? how are you doing?', { length: 20, separator: '?' })).toBe('hello world...');
    expect(truncate('section [1] details and notes', { length: 20, separator: '[' })).toBe('section ...');
    expect(truncate('part (A) overview notes', { length: 20, separator: '(' })).toBe('part ...');
    expect(truncate('a + b + c + d + e', { length: 12, separator: '+' })).toBe('a + b ...');
    expect(truncate('one*two*three*four', { length: 12, separator: '*' })).toBe('one*two...');
    expect(truncate('hello.world.foo.bar', { length: 15, separator: '.' })).toBe('hello.world...');
    expect(truncate('hello world foo bar', { length: 15, separator: '.' })).toBe('hello world ...');
    expect(truncate('path\\to\\nested\\file', { length: 15, separator: '\\' })).toBe('path\\to...');
  });
});
