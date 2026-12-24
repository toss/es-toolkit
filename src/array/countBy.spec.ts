import { describe, expect, it } from 'vitest';
import { countBy } from './countBy.ts';

describe('countBy', () => {
  it('should count the occurrences of each item in an array', () => {
    const arr = [1, 2, 3, 4, 5, 1, 2, 3, 4, 5];
    const result = countBy(arr, String);

    expect(result).toEqual({
      '1': 2,
      '2': 2,
      '3': 2,
      '4': 2,
      '5': 2,
    });
  });
  it('should count the occurrences of each item in an array that applied transformer', () => {
    const arr = [1, 2, 3, 4, 5, 1, 2, 3, 4, 5];
    const result = countBy(arr, item => (item % 2 === 0 ? 'even' : 'odd'));

    expect(result).toEqual({
      odd: 6,
      even: 4,
    });
  });

  it('should pass index to mapper function', () => {
    const arr = ['a', 'b', 'c', 'd'];
    const result = countBy(arr, (item, index) => (index < 2 ? 'first' : 'rest'));

    expect(result).toEqual({
      first: 2,
      rest: 2,
    });
  });

  it('should pass array to mapper function', () => {
    const arr = [1, 2, 3, 4];
    const result = countBy(arr, (item, index, array) => (item < array.length / 2 ? 'small' : 'large'));

    expect(result).toEqual({
      small: 1,
      large: 3,
    });
  });

  it('should count keys that are also property names of `Object.prototype`', () => {
    const words = ['toString', 'constructor', 'toString', 'valueOf'];
    const result = countBy(words, word => word);

    expect(result).toEqual({
      toString: 2,
      constructor: 1,
      valueOf: 1,
    });
  });

  it('should skip unsafe keys like __proto__', () => {
    const words = ['__proto__', 'apple', '__proto__'];
    const result = countBy(words, word => word);

    expect(result).toEqual({ apple: 1 });
    expect(Object.hasOwn(result, '__proto__')).toBe(false);
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
  });
});
