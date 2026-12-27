import { describe, expect, it, vi } from 'vitest';
import { chunk } from './chunk.ts';

function closableSource<T>(values: readonly T[]) {
  let closed = false;
  function* generate() {
    try {
      yield* values;
    } finally {
      closed = true;
    }
  }
  return { source: generate(), isClosed: () => closed };
}

describe('chunk', () => {
  it('groups elements into arrays of the given size', () => {
    expect(chunk([1, 2, 3, 4].values(), 2).toArray()).toEqual([
      [1, 2],
      [3, 4],
    ]);
  });

  it('keeps a shorter final chunk', () => {
    expect(chunk([1, 2, 3, 4, 5].values(), 2).toArray()).toEqual([[1, 2], [3, 4], [5]]);
  });

  it('does not call next again after the source reports done in a partial chunk', () => {
    const source = [1, 2, 3].values();
    const next = vi.spyOn(source, 'next');

    expect(chunk(source, 2).toArray()).toEqual([[1, 2], [3]]);
    expect(next).toHaveBeenCalledTimes(4);
  });

  it('yields nothing for an empty source', () => {
    expect(chunk([].values(), 3).toArray()).toEqual([]);
  });

  it('throws when size is not a positive integer', () => {
    expect(() => chunk([1].values(), 0)).toThrow('Size must be an integer greater than zero.');
    expect(() => chunk([1].values(), -1)).toThrow('Size must be an integer greater than zero.');
    expect(() => chunk([1].values(), 1.5)).toThrow('Size must be an integer greater than zero.');
  });

  it('is lazy and bounded by take over an infinite source', () => {
    let n = 0;
    const infinite: Iterator<number> = { next: () => ({ value: n++, done: false }) };

    expect(chunk(infinite, 2).take(2).toArray()).toEqual([
      [0, 1],
      [2, 3],
    ]);
  });

  it('is single-shot once consumed', () => {
    const it = chunk([1, 2, 3].values(), 2);
    expect(it.toArray()).toEqual([[1, 2], [3]]);
    expect(it.toArray()).toEqual([]);
  });

  it('closes the source when the consumer stops early', () => {
    const { source, isClosed } = closableSource([1, 2, 3, 4, 5, 6]);

    chunk(source, 2).take(1).toArray();

    expect(isClosed()).toBe(true);
  });
});
