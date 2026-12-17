import { describe, expect, it } from 'vitest';
import { unset } from './unset';
import { numberProto } from '../_internal/numberProto';
import { stringProto } from '../_internal/stringProto';
import { symbol } from '../_internal/symbol';
import { toString } from '../util/toString';

describe('unset', () => {
  it('should unset property values', () => {
    ['a', ['a']].forEach(path => {
      const object = { a: 1, c: 2 };
      expect(unset(object, path)).toBe(true);
      expect(object).toEqual({ c: 2 });
    });
  });

  it('should preserve the sign of `0`', () => {
    const props = [-0, Object(-0), 0, Object(0)];
    const expected = props.map(() => [true, false]);

    const actual = props.map(key => {
      const object = { '-0': 'a', 0: 'b' };
      return [unset(object, key), toString(key) in object];
    });

    expect(actual).toEqual(expected);
  });

  it('should unset symbol keyed property values', () => {
    const object: any = {};
    object[symbol] = 1;

    expect(unset(object, symbol)).toBe(true);
    expect(symbol in object).toBe(false);
  });

  it('should unset deep property values', () => {
    ['a.b', ['a', 'b']].forEach(path => {
      const object = { a: { b: null } };
      expect(unset(object, path)).toBe(true);
      expect(object).toEqual({ a: {} });
    });
  });

  it('should handle complex paths', () => {
    const paths = [
      'a[-1.23]["[\\"b\\"]"].c[\'[\\\'d\\\']\'][\ne\n][f].g',
      ['a', '-1.23', '["b"]', 'c', "['d']", '\ne\n', 'f', 'g'],
    ];

    paths.forEach(path => {
      const object = {
        a: {
          '-1.23': {
            '["b"]': {
              c: { "['d']": { '\ne\n': { f: { g: 8 } } } },
            },
          },
        },
      };
      expect(unset(object, path)).toBe(true);
      expect('g' in object.a[-1.23]['["b"]'].c["['d']"]['\ne\n'].f).toBe(false);
    });
  });

  it('should return `true` for nonexistent paths', () => {
    const object = { a: { b: { c: null } } };

    ['z', 'a.z', 'a.b.z', 'a.b.c.z'].forEach(path => {
      expect(unset(object, path)).toBe(true);
    });

    expect(object).toEqual({ a: { b: { c: null } } });
  });

  it('should not error when `object` is nullish', () => {
    const values = [null, undefined];
    const expected = [
      [true, true],
      [true, true],
    ];

    const actual = values.map(value => {
      try {
        return [unset(value, 'a.b'), unset(value, ['a', 'b'])];
      } catch (e: any) {
        return e.message;
      }
    });

    expect(actual).toEqual(expected);
  });

  it('should follow `path` over non-plain objects', () => {
    const object = { a: '' };
    const paths = ['constructor.prototype.a', ['constructor', 'prototype', 'a']];

    paths.forEach(path => {
      numberProto.a = 1;

      const actual = unset(0, path);
      expect(actual).toBe(false);
      expect('a' in numberProto).toBe(true);

      delete numberProto.a;
    });

    ['a.replace.b', ['a', 'replace', 'b']].forEach(path => {
      stringProto.replace.b = 1;

      const actual = unset(object, path);
      expect(actual).toBe(true);
      expect('a' in stringProto.replace).toBe(false);

      delete stringProto.replace.b;
    });
  });

  it('should return `false` for non-configurable properties', () => {
    const object = { b: { c: {} } };
    const symbol = Symbol('a');

    Object.defineProperty(object, 'a', {
      configurable: false,
      enumerable: true,
      writable: true,
      value: 1,
    });

    Object.defineProperty(object, symbol, {
      configurable: false,
      enumerable: true,
      writable: true,
      value: 1,
    });

    Object.defineProperty(object.b.c, 'a', {
      configurable: false,
      enumerable: true,
      writable: true,
      value: 1,
    });

    expect(unset(object, 'a')).toBe(false);
    expect(unset(object, symbol)).toBe(false);
    expect(unset(object, 'b.c.a')).toBe(false);
  });

  it('should return `true` when the target property is undefined', () => {
    const object = { a: { b: {} } };

    expect(unset(object, 'a.b.c')).toBe(true);
    expect(unset(object, 'c')).toBe(true);
    expect(unset(object, 0)).toBe(true);
    expect(unset(object, Symbol('a'))).toBe(true);
  });

  it('should not delete root properties from nonexistent paths', () => {
    const object = { b: null };

    expect(unset(object, 'a.b')).toBe(true);
    expect(object).toEqual({ b: null });
  });

  it('should prioritize a literal key over a path when the literal value is undefined', () => {
    const object: Record<string, unknown> = { 'a.b': undefined, a: { b: 99 } };

    expect(unset(object, 'a.b')).toBe(true);
    expect(Object.hasOwn(object, 'a.b')).toBe(false);
    expect((object.a as { b: number }).b).toBe(99);
  });

  it('should delete a literal undefined-valued key even without a nested counterpart', () => {
    const object: Record<string, unknown> = { 'x.y': undefined };

    expect(unset(object, 'x.y')).toBe(true);
    expect(Object.hasOwn(object, 'x.y')).toBe(false);
  });

  it('should prevent prototype pollution by rejecting __proto__ deletion', () => {
    expect(unset({ ['__proto__']: {} }, '__proto__')).toBe(false);
    expect(unset({ ['__proto__']: {} }, ['__proto__'])).toBe(false);
  });

  it('should not be polluted in compat/unset', () => {
    unset({}, '__proto__.toString');
    expect({}.toString).not.toBeUndefined();

    const object = { a: 1 };
    expect(unset(object, '__proto__')).toBe(false);
    expect(unset(object, { toString: () => '__proto__' } as unknown as string)).toBe(false);
    expect(unset({ a: {} }, { toString: () => 'a.__proto__' } as unknown as string)).toBe(false);
    expect(unset(object, ['a', '__proto__'])).toBe(false);
  });

  it('should not reach a built-in prototype through a deep path', () => {
    const key = 'unsetBuiltInPrototypeProbe';
    const paths = [
      `constructor.prototype.${key}`,
      ['constructor', 'prototype', key],
      [['constructor'], ['prototype'], key],
      `a.constructor.prototype.${key}`,
      ['a', 'constructor', 'prototype', key],
      [['__proto__'], key],
      [{ toString: () => '__proto__' }, key],
      { toString: () => `a.__proto__.${key}` },
    ];

    (Object.prototype as any)[key] = 1;

    try {
      for (const path of paths) {
        expect(unset({ a: {} }, path as any)).toBe(false);
        expect((Object.prototype as any)[key]).toBe(1);
      }
    } finally {
      delete (Object.prototype as any)[key];
    }
  });

  it('should read each path segment only once', () => {
    const key = 'unsetSegmentProbe';
    let calls = 0;
    const segment = {
      toString() {
        calls += 1;

        if (calls === 1) {
          return 'safe';
        }

        return 'constructor';
      },
    };

    (Object.prototype as any)[key] = 1;

    try {
      unset({ safe: {} }, [segment, 'prototype', key] as any);

      expect((Object.prototype as any)[key]).toBe(1);
    } finally {
      delete (Object.prototype as any)[key];
    }
  });

  it('should still delete own `constructor` and `prototype` properties at the end of a path', () => {
    const object = { a: { constructor: 1, prototype: 2 } };

    expect(unset(object, 'a.constructor')).toBe(true);
    expect(unset(object, ['a', 'prototype'])).toBe(true);
    expect(object).toEqual({ a: {} });
  });

  it('should not delete through `constructor` or `prototype` segments even when the keys are own properties', () => {
    const object = { constructor: { a: 1 }, prototype: { b: 2 } };

    expect(unset(object, 'constructor.a')).toBe(false);
    expect(unset(object, ['prototype', 'b'])).toBe(false);
    expect(object).toEqual({ constructor: { a: 1 }, prototype: { b: 2 } });
  });

  it('should not delete from the `prototype` of a function', () => {
    function Foo() {}
    Foo.prototype.method = () => 1;

    expect(unset(Foo, 'prototype.method')).toBe(false);
    expect(Foo.prototype.method).toBeDefined();
  });

  it('should delete properties whose value is `undefined`', () => {
    const object = { a: { b: undefined, c: 1 } };
    expect(unset(object, 'a.b')).toBe(true);
    expect(object).toEqual({ a: { c: 1 } });
    expect('b' in object.a).toBe(false);

    const array = [undefined, 1];
    expect(unset(array, 0)).toBe(true);
    expect(0 in array).toBe(false);

    const key = Symbol('key');
    const withSymbol = { [key]: undefined };
    expect(unset(withSymbol, key)).toBe(true);
    expect(key in withSymbol).toBe(false);
  });

  it('should use an object with a custom `toString` as a string path', () => {
    const object = { a: { b: 1, c: 2 } };
    expect(unset(object, { toString: () => 'a.b' } as unknown as string)).toBe(true);
    expect(object).toEqual({ a: { c: 2 } });
  });

  it('should unset empty-string keys produced by a leading or trailing dot', () => {
    const object = { a: { '': 1 }, '': { b: 2 } };
    expect(unset(object, 'a.')).toBe(true);
    expect(unset(object, '.b')).toBe(true);
    expect(object).toEqual({ a: {}, '': {} });
  });
});
