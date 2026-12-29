import { describe, expect, it } from 'vitest';
import { unionBy } from './unionBy';

describe('unionBy', () => {
  it('should work with a `mapper`', () => {
    expect(unionBy([2.1], [1.2, 2.3], Math.floor)).toEqual([2.1, 1.2]);
    expect(unionBy([{ x: 1 }], [{ x: 2 }, { x: 1 }], ({ x }) => x)).toEqual([{ x: 1 }, { x: 2 }]);
  });

  it('should pass only the item argument to the mapper', () => {
    expect(unionBy(['1', '2', '3'], ['2', '3'], parseInt)).toEqual(['1', '2', '3']);

    const argCounts: number[] = [];
    unionBy(['a', 'b'], ['b', 'c'], (...args: unknown[]) => {
      argCounts.push(args.length);
      return args[0];
    });
    expect(argCounts).toEqual([1, 1, 1, 1]);
  });
});
