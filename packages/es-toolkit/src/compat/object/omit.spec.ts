import { describe, expect, it } from 'vitest';
import { omit } from './omit';
import { objectProto } from '../_internal/objectProto';
import { stringProto } from '../_internal/stringProto';
import { toArgs } from '../_internal/toArgs';

describe('omit', () => {
  it('should omit deep properties', () => {
    const obj = { a: { b: { c: 1 } }, d: { e: 2 }, f: { g: 3 }, 'f.g': 4 };
    const result = omit(obj, ['a.b.c', 'f.g']);
    expect(result).toEqual({ a: { b: {} }, d: { e: 2 }, f: { g: 3 } });
  });

  const args = toArgs(['a', 'c']);
  const object = { a: 1, b: 2, c: 3, d: 4 };
  const nested = { a: 1, b: { c: 2, d: 3 } };

  it('should avoid deep cloning if not omitting deep properties', () => {
    expect(omit(nested, 'a').b).toBe(nested.b);
  });

  it('should flatten `paths`', () => {
    expect(omit(object, 'a', 'c')).toEqual({ b: 2, d: 4 });
    expect(omit(object, ['a', 'd'], 'c')).toEqual({ b: 2 });
  });

  it('should support deep paths', () => {
    expect(omit(nested, 'b.c')).toEqual({ a: 1, b: { d: 3 } });
  });

  it('should support path arrays', () => {
    const object = { 'a.b': 1, a: { b: 2 } };
    // @ts-expect-error - path is a string
    const actual = omit(object, [['a.b']]);

    expect(actual).toEqual({ a: { b: 2 } });
  });

  it('should treat a key array as a single deep path', () => {
    const object = { a: { b: 1, c: 2 }, d: 3 };
    // @ts-expect-error - path is a string
    expect(omit(object, [['a', 'b']])).toEqual({ a: { c: 2 }, d: 3 });
    // @ts-expect-error - path is a string
    expect(omit(object, [['a', 'b'], 'd'])).toEqual({ a: { c: 2 } });
  });

  it('should omit a key over a path', () => {
    const object = { 'a.b': 1, a: { b: 2 } };

    ['a.b', ['a.b']].forEach(path => {
      expect(omit(object, path)).toEqual({ a: { b: 2 } });
    });
  });

  it('should coerce `paths` to strings', () => {
    expect(omit({ 0: 'a' }, 0)).toEqual({});
  });

  it('should return an empty object when `object` is nullish', () => {
    [null, undefined].forEach(value => {
      objectProto.a = 1;
      const actual = omit(value, 'valueOf');
      delete objectProto.a;
      expect(actual).toEqual({});
    });
  });

  // Manipulating prototypes is an anti-pattern
  // oxlint-disable-next-line vitest/no-disabled-tests
  it.skip('should work with a primitive `object`', () => {
    stringProto.a = 1;
    stringProto.b = 2;

    // eslint-disable-next-line
    // @ts-ignore
    expect(omit('', 'b').a).toEqual(1);
    // eslint-disable-next-line
    // @ts-ignore
    expect(omit('', 'b').b).not.toEqual(2);

    delete stringProto.a;
    delete stringProto.b;
  });

  it('should work with `arguments` object `paths`', () => {
    // eslint-disable-next-line
    // @ts-ignore
    expect(omit(object, args)).toEqual({ b: 2, d: 4 });
  });

  it('should not mutate `object`', () => {
    ['a', ['a'], 'a.b', ['a.b']].forEach(path => {
      const object = { a: { b: 2 } };
      omit(object, path);
      expect(object).toEqual({ a: { b: 2 } });
    });
  });

  it('should handle array-like objects as keys', () => {
    const object = { a: 1, b: 2, c: 3 };
    const keys = { 0: 'a', 1: 'c', length: 2 };
    // eslint-disable-next-line
    // @ts-ignore
    const result = omit(object, keys);

    expect(result).toEqual({ b: 2 });
  });

  it('should not add any keys after omitting', () => {
    const obj = { a: 1, b: 2, c: 3, length: 5 };

    const result = omit(obj, 'a', 'c');

    expect(result).toEqual({ b: 2, length: 5 });
    expect('0' in result).toBe(false);
    expect('1' in result).toBe(false);
    expect('2' in result).toBe(false);
    expect('3' in result).toBe(false);
    expect('4' in result).toBe(false);
  });

  it('should not delete properties from a built-in prototype', () => {
    const key = 'omitBuiltInPrototypeProbe';

    (Object.prototype as any)[key] = 1;

    try {
      omit({}, [`constructor.prototype.${key}`]);

      expect((Object.prototype as any)[key]).toBe(1);
    } finally {
      delete (Object.prototype as any)[key];
    }
  });

  it('should keep values behind `constructor` or `prototype` path segments', () => {
    const object = { prototype: { a: 1, b: 2 }, constructor: { c: 3 } };

    expect(omit(object, ['prototype.a', 'constructor.c'])).toEqual(object);
  });

  it('should still omit `constructor` and `prototype` at the end of a path', () => {
    const object = { a: { constructor: 1, prototype: 2, b: 3 } };

    expect(omit(object, ['a.constructor', 'a.prototype'])).toEqual({ a: { b: 3 } });
  });

  it('should omit deep properties whose value is `undefined`', () => {
    const result = omit({ a: { b: undefined, c: 1 } }, 'a.b');

    expect(result).toEqual({ a: { c: 1 } });
    expect('b' in result.a!).toBe(false);
  });

  it('should use an object with a custom `toString` as a string path', () => {
    const object = { a: { b: 1, c: 2 } };

    expect(omit(object, { toString: () => 'a.b' } as unknown as string)).toEqual({ a: { c: 2 } });
    expect(object).toEqual({ a: { b: 1, c: 2 } });
  });

  it('should omit empty-string keys produced by a leading or trailing dot', () => {
    const object = { a: { '': 1, b: 2 }, '': { c: 3, d: 4 } };
    expect(omit(object, ['a.', '.c'])).toEqual({ a: { b: 2 }, '': { d: 4 } });
  });

  it('should keep an own `__proto__` key instead of using it as the prototype, like lodash', () => {
    const source = JSON.parse('{"__proto__": {"isAdmin": true}, "x": 1}');
    const result: any = omit(source, 'y');

    expect(Object.keys(result)).toEqual(['__proto__', 'x']);
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
    expect(result.isAdmin).toBeUndefined();
    expect(Object.getOwnPropertyDescriptor(result, '__proto__')?.value).toEqual({ isAdmin: true });
  });

  it('should omit an own `__proto__` key without changing the prototype, like lodash', () => {
    const source = JSON.parse('{"__proto__": {"isAdmin": true}, "x": 1}');

    for (const path of ['__proto__', ['__proto__']]) {
      const result: any = omit(source, path);

      expect(Object.keys(result)).toEqual(['x']);
      expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
      expect(result.isAdmin).toBeUndefined();
    }
  });
});
