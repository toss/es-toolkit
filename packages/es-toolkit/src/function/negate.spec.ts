import { describe, expect, it } from 'vitest';
import { negate } from './negate';

describe('negate', () => {
  it('should negate the given predicate function', () => {
    expect(typeof negate(() => true)).toBe('function');
    expect(negate(() => true)()).toBe(false);
    expect(negate(() => false)()).toBe(true);

    function isEven(n: number) {
      return n % 2 === 0;
    }
    expect([1, 2, 3, 4, 5, 6].filter(negate(isEven))).toEqual([1, 3, 5]);
  });

  it('should preserve this context', () => {
    const object = {
      value: 42,
      isNegative: negate(function (this: { value: number }) {
        return this.value < 0;
      }),
    };

    expect(object.isNegative()).toBe(true);
  });
});
