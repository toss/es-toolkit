import { describe, expect, it } from 'vitest';
import { round } from './round';

describe('round function', () => {
  it('rounds a number to zero decimal places by default', () => {
    expect(round(1.5)).toBe(2);
    expect(round(1.4)).toBe(1);
    // JavaScript는 반올림 하는 부분이 정확히 음수 0.5라면 +∞방향, 즉, 정수로 반올림 한다.
    // If the fractional portion is exactly 0.5, the argument is rounded to the next integer in the direction of +∞. (positive number)
    expect(round(-1.5)).toBe(-1);
  });

  it('rounds a number to a specified number of decimal places', () => {
    expect(round(1.2345, 2)).toBe(1.23);
    expect(round(1.2365, 2)).toBe(1.24);
    expect(round(-1.2345, 2)).toBe(-1.23);
    expect(round(-1.2365, 2)).toBe(-1.24);
  });

  it('handles zero precision as default precision', () => {
    expect(round(1.999)).toBe(2);
    expect(round(-1.999)).toBe(-2);
  });

  it('handles negative numbers properly', () => {
    // JavaScript는 반올림 하는 부분이 정확히 음수 0.5라면 +∞방향, 즉, 정수로 반올림 한다.
    // If the fractional portion is exactly 0.5, the argument is rounded to the next integer in the direction of +∞. (positive number)
    expect(round(-1.2345, 3)).toBe(-1.234);
    expect(round(-1.2344, 3)).toBe(-1.234);
  });

  it('rounds correctly at high precision levels', () => {
    expect(round(1.123456789, 5)).toBe(1.12346);
    expect(round(-1.123456789, 5)).toBe(-1.12346);
  });

  it('rounds correctly with edge cases', () => {
    expect(round(1.25, 1)).toBe(1.3);
    // JavaScript는 반올림 하는 부분이 정확히 음수 0.5라면 +∞방향, 즉, 정수로 반올림 한다.
    // If the fractional portion is exactly 0.5, the argument is rounded to the next integer in the direction of +∞. (positive number)
    expect(round(-1.25, 1)).toBe(-1.2);
    // JavaScript는 일반적인 다른 언어들과 다르게 Round half to even 으로 동작하지 않는다.
    // The round function in JavaScript does not work as 'Round half to Even'
    expect(round(-1.35, 1)).toBe(-1.3);
  });

  it('works with zero', () => {
    expect(round(0)).toBe(0);
  });

  it('works with precision leading to no rounding', () => {
    expect(round(8.88888, 5)).toBe(8.88888);
  });

  it('rounds decimals that are stored just below a half boundary', () => {
    expect(round(1.005, 2)).toBe(1.01);
    expect(round(5.015, 2)).toBe(5.02);
    expect(round(1.555, 2)).toBe(1.56);
    expect(round(1.45, 1)).toBe(1.5);
    expect(round(0.285, 2)).toBe(0.29);
  });

  it('rounds negative decimals at a half boundary toward positive infinity', () => {
    expect(round(-1.005, 2)).toBe(-1);
    expect(round(-1.015, 2)).toBe(-1.01);
    expect(round(-5.015, 2)).toBe(-5.01);
  });

  it('does not round up decimals just below a half boundary', () => {
    expect(round(1.0049999999999997, 2)).toBe(1);
    expect(round(1.0049, 2)).toBe(1);
  });

  it('returns numbers that have no fractional digits left to round as they are', () => {
    expect(round(1e21, 2)).toBe(1e21);
    expect(round(-1e21, 2)).toBe(-1e21);
    expect(round(1.5, 400)).toBe(1.5);
    expect(round(1e308, 10)).toBe(1e308);
  });

  it('returns non-finite numbers as they are', () => {
    expect(round(NaN, 2)).toBe(NaN);
    expect(round(Infinity, 2)).toBe(Infinity);
    expect(round(-Infinity, 2)).toBe(-Infinity);
  });

  it('rounds with negative precision', () => {
    expect(round(1234.5, -2)).toBe(1200);
    expect(round(1250, -2)).toBe(1300);
  });

  it('handles zero and non-finite values with extreme precisions without returning NaN', () => {
    expect(round(0, 400)).toBe(0);
    expect(Object.is(round(-0, 400), -0)).toBe(true);
    expect(round(123, -325)).toBe(0);
    expect(Object.is(round(-123, -325), -0)).toBe(true);
    expect(round(Infinity, -325)).toBe(Infinity);
    expect(round(-Infinity, -325)).toBe(-Infinity);
    expect(round(NaN, -325)).toBeNaN();
  });

  it('keeps tiny numbers when the precision is beyond what a double can hold', () => {
    expect(round(1e-320, 400)).toBe(1e-320);
    expect(round(1.234e-300, 309)).toBe(1.234e-300);
  });

  it('handles edge cases where precision is not integer', () => {
    const value = 1.2345;
    const precision = 3.1;
    expect(() => round(value, precision)).toThrow('Precision must be an integer.');
  });
});
