import { describe, expect, expectTypeOf, it } from 'vitest';
import { merge } from './merge';

describe('merge', () => {
  it('should merge properties from source object into target object', () => {
    const target = { a: 1, b: 2 };
    const source = { b: 3, c: 4 };
    const result = merge(target, source);

    expect(result).toEqual({ a: 1, b: 3, c: 4 });
  });

  it('should deeply merge nested objects', () => {
    const target = { a: { x: 1, y: 2 }, b: 2 };
    const source = { a: { y: 3, z: 4 }, c: 5 };
    const result = merge(target, source);

    expect(result).toEqual({ a: { x: 1, y: 3, z: 4 }, b: 2, c: 5 });

    const names = {
      characters: [{ name: 'barney' }, { name: 'fred' }],
    };

    const ages = {
      characters: [{ age: 36 }, { age: 40 }],
    };

    const heights = {
      characters: [{ height: '5\'4"' }, { height: '5\'5"' }],
    };

    const expected = {
      characters: [
        { name: 'barney', age: 36, height: '5\'4"' },
        { name: 'fred', age: 40, height: '5\'5"' },
      ],
    };

    expect(merge(merge(names, ages), heights)).toEqual(expected);

    const target2 = { a: [1, 2], b: { x: 1 } };
    const source2 = { a: [3], b: { y: 2 } };
    expect(merge(target2, source2)).toEqual({ a: [3, 2], b: { x: 1, y: 2 } });
  });

  it('should merge arrays deeply', () => {
    const target = { a: [1, 2] };
    const source = { a: [3, 4] };
    const result = merge(target, source);

    expect(result).toEqual({ a: [3, 4] });
  });

  it('should handle merging with null values', () => {
    const target = { a: null };
    const source = { a: [1, 2, 3] };
    const result = merge(target, source);

    expect(result).toEqual({ a: [1, 2, 3] });
  });

  it('should handle merging arrays into non-array target values', () => {
    const numbers = [1, 2, 3];

    const target = { a: 1, b: {} };
    const source = { b: numbers, c: 4 };
    const result = merge(target, source);

    expect(result).toEqual({ a: 1, b: { '0': 1, '1': 2, '2': 3 }, c: 4 });
    expect(result.b).not.toBe(numbers);
  });

  it('should create new plain object when merged', () => {
    const plainObject = { b: 2 } as const;

    const target = {};
    const source = { a: plainObject };
    const result = merge(target, source);

    expect(result).toEqual({ a: plainObject });
    expect(result.a).not.toBe(plainObject);
  });

  it('should handle merging values that are neither arrays nor plain objects', () => {
    const date = new Date();
    const target = {};
    const source = { a: date };
    const result = merge(target, source);

    expect(result).toEqual({ a: date });
    // unlike arrays and plain objects, the original value is used.
    expect(result.a).toBe(date);
  });

  it('should not overwrite existing values with undefined from source', () => {
    const target = { a: 1, b: 2 };
    const source = { b: undefined, c: 3 };
    const result = merge(target, source);

    expect(result).toEqual({ a: 1, b: 2, c: 3 });
  });

  it('should handle merging of deeply nested objects with arrays and objects', () => {
    const target = { a: { b: { c: [1] } } };
    const source = { a: { b: { c: [2], d: 3 }, e: [4] } };
    const result = merge(target, source);

    expect(result).toEqual({ a: { b: { c: [2], d: 3 }, e: [4] } });
  });

  it('should skip unsafe properties like __proto__', () => {
    const target = { a: 1 };
    const source = Object.create(null);
    source.__proto__ = { b: 2 };
    source.a = 2;
    const result = merge(target, source);

    expect(result).toEqual({ a: 2 });
    expect(result.__proto__).toBe(Object.prototype);
  });

  it('should behave like recursive Object.assign, applying the same logic to nested properties', () => {
    const topLevelArray = merge(['1'], { a: 2 });
    const topLevelObject = merge({ a: 2 }, ['1']);

    const nestedArray = merge({ x: ['1'] }, { x: { a: 2 } });
    const nestedObject = merge({ x: { a: 2 } }, { x: ['1'] });

    expect(Array.isArray(topLevelArray)).toBe(true);
    expect(topLevelArray[0]).toBe('1');
    expect((topLevelArray as any).a).toBe(2);

    expect(typeof topLevelObject).toBe('object');
    expect(topLevelObject).toEqual({ a: 2, 0: '1' });

    expect(typeof nestedObject.x).toBe('object');
    expect(nestedObject.x).toEqual({ a: 2, 0: '1' });
    expect(nestedObject.x[0]).toBe('1');

    expect(Array.isArray(nestedArray.x)).toBe(true);
    expect(nestedArray.x[0]).toBe('1');
    expect((nestedArray.x as any).a).toBe(2);
  });

  it('should type nested objects as a deep merge, not a shallow intersection', () => {
    const target = { a: 1, b: { x: 1, y: 2 } };
    const source = { b: { y: 3, z: 4 }, c: 5 };
    const result = merge(target, source);

    expectTypeOf(result).toEqualTypeOf<{
      a: number;
      b: { x: number; y: number; z: number };
      c: number;
    }>();
  });

  it('should use the source type when a defined source property overwrites the target', () => {
    const target = { a: 1 as const };
    const source = { a: 2 as const };
    const result = merge(target, source);

    expectTypeOf(result.a).toEqualTypeOf<2>();
  });

  it('does not collapse to never when an optional source property may be skipped', () => {
    const target: { b: string | undefined } = { b: undefined };
    const source: { b?: string } = {};
    const result = merge(target, source);

    expectTypeOf(result.b).not.toBeNever();
    expectTypeOf(result.b).toEqualTypeOf<string | undefined>();
  });

  it('keeps a plain intersection for keys present on only one side', () => {
    const target = { a: 1 };
    const source = { b: 'x' };
    const result = merge(target, source);

    expectTypeOf(result).toEqualTypeOf<{ a: number; b: string }>();
  });

  it('returns the same type when merging two objects of the same type', () => {
    const stringOptions: { value: string & {} } = { value: 'a' };
    const arrayOptions: { value: string[] | string[][] } = { value: ['a'] };

    expectTypeOf(merge(stringOptions, stringOptions)).toEqualTypeOf<typeof stringOptions>();
    expectTypeOf(merge(arrayOptions, arrayOptions)).toEqualTypeOf<typeof arrayOptions>();
  });

  it('keeps the target type when merging a partial of the same type', () => {
    type Options = { color: string | number | string[] | string[][]; title: 'x' | 'y' | (string & {}) };
    const defaults: Options = { color: 'red', title: 'x' };
    const overrides: Partial<Options> = { title: 'custom' };

    expectTypeOf(merge(defaults, overrides)).toMatchTypeOf<Options>();
    expectTypeOf(merge(defaults, { color: ['red'] })).toEqualTypeOf<{
      color: string[] | Array<string | string[]>;
      title: 'x' | 'y' | (string & {});
    }>();
  });

  it('keeps keys that exist only on the source even when the source is a subtype of the target', () => {
    const target: { a: number } = { a: 1 };
    const source: { a: number; b: string } = { a: 2, b: 'x' };

    expectTypeOf(merge(target, source)).toEqualTypeOf<{ a: number; b: string }>();
  });

  it('drops optional and nullable defaults that a defined override replaces', () => {
    interface Options {
      retry?: { count: number };
      onError: ((error: Error) => void) | null;
      name: string | undefined;
      tags: string[] | null;
    }
    const defaults: Options = { onError: null, name: undefined, tags: null };
    const overrides: { retry: { count: number }; onError: (error: Error) => void; name: string; tags: string[] } = {
      retry: { count: 3 },
      onError: () => {},
      name: 'x',
      tags: ['a'],
    };

    const result = merge(defaults, overrides);

    expect(result).toEqual({ retry: { count: 3 }, onError: overrides.onError, name: 'x', tags: ['a'] });
    expectTypeOf(result.retry.count).toEqualTypeOf<number>();
    expectTypeOf(result.onError).toEqualTypeOf<(error: Error) => void>();
    expectTypeOf(result.name).toEqualTypeOf<string>();
    expectTypeOf(result.tags).toEqualTypeOf<string[]>();

    const partial: Partial<{ a: { x: number } }> = {};
    expectTypeOf(merge(partial, { a: { x: 1 } }).a.x).toEqualTypeOf<number>();
  });

  it('should keep circular references in the source instead of overflowing the stack', () => {
    const source: any = { x: 1 };
    source.self = source;

    const result = merge({}, source);

    expect(result.x).toBe(1);
    expect(result.self).toBe(result);
    expect(result).not.toBe(source);
  });

  it('should keep circular references inside nested arrays', () => {
    const source: any = { items: [1] };
    source.items.push(source);

    const result = merge({}, source);

    expect(result.items[0]).toBe(1);
    expect(result.items[1]).toBe(result);
  });
});
