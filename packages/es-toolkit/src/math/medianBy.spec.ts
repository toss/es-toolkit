import { describe, expect, it } from 'vitest';
import { medianBy } from './medianBy';

describe('medianBy', () => {
  it('calculates the median of values extracted from objects with odd number of elements', () => {
    const result = medianBy([{ a: 1 }, { a: 2 }, { a: 3 }, { a: 4 }, { a: 5 }], x => x.a);
    expect(result).toEqual(3);
  });

  it('calculates the median of values extracted from objects with even number of elements', () => {
    const result = medianBy([{ a: 1 }, { a: 2 }, { a: 3 }, { a: 4 }], x => x.a);
    expect(result).toEqual(2.5);
  });

  it('returns the correct median for unsorted values', () => {
    const result = medianBy([{ a: 5 }, { a: 2 }, { a: 1 }, { a: 4 }, { a: 3 }], x => x.a);
    expect(result).toEqual(3);
  });

  it('returns NaN for empty arrays', () => {
    type Person = { name: string; age: number };
    const people: Person[] = [];
    expect(medianBy(people, x => x.age)).toEqual(NaN);
  });

  it('returns the single element for arrays with one element', () => {
    expect(medianBy([{ a: 42 }], x => x.a)).toEqual(42);
  });

  it('returns NaN when getValue returns NaN for any element', () => {
    expect(medianBy([{ a: NaN }, { a: 1 }, { a: 2 }], x => x.a)).toBeNaN();
    expect(medianBy([{ a: 1 }, { a: NaN }, { a: 2 }], x => x.a)).toBeNaN();
    expect(medianBy([{ a: 1 }, { a: 2 }, { a: NaN }], x => x.a)).toBeNaN();
    expect(medianBy([{ a: 1 }, { a: 2 }, { a: 3 }, { a: NaN }], x => x.a)).toBeNaN();
  });

  it('returns NaN when getValue converts a missing property to NaN', () => {
    const items: Array<{ a?: number }> = [{ a: 1 }, {}, { a: 3 }];
    expect(medianBy(items, x => Number(x.a))).toBeNaN();
  });

  it('sorts Infinity and -Infinity like other numbers', () => {
    expect(medianBy([{ a: Infinity }, { a: 1 }, { a: -Infinity }], x => x.a)).toBe(1);
    expect(medianBy([{ a: Infinity }, { a: 2 }, { a: -Infinity }, { a: 1 }], x => x.a)).toBe(1.5);
  });
});
