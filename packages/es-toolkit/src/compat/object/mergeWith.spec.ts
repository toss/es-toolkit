import { describe, expect, it, vi } from 'vitest';
import { cloneDeep } from './cloneDeep';
import { mergeWith } from './mergeWith';
import { last } from '../../array/last';
import { identity } from '../../function/identity';
import { noop } from '../../function/noop';

describe('mergeWith', () => {
  it('should replace `source1` Date with `source2` Date instead of deep merging', () => {
    const source1 = { a: 1, b: { x: 1, y: 2 }, c: new Date('2025-01-01') };
    const source2 = { b: { y: 3, z: 4 }, c: new Date('2000-01-01') };

    const actual = mergeWith({}, source1, source2, noop);

    expect(actual).toEqual({
      a: 1,
      b: { x: 1, y: 3, z: 4 },
      c: new Date('2000-01-01'),
    });
  });

  it('should replace a plain object with a Date source when `customizer` returns `undefined`', () => {
    const source = { a: new Date(0) };

    const actual = mergeWith({ a: { b: 1 } }, source, noop);

    expect(actual.a).toBe(source.a);
  });

  it('should replace a plain object with a class instance source when `customizer` returns `undefined`', () => {
    class Foo {
      a = 1;
    }

    const source = { a: new Foo() };

    const actual = mergeWith({ a: { b: 1 } }, source, noop);

    expect(actual.a).toBe(source.a);
  });

  it('should handle merging when `customizer` returns `undefined`', () => {
    let actual: any = mergeWith({ a: { b: [1, 1] } }, { a: { b: [0] } }, noop);
    expect(actual).toEqual({ a: { b: [0, 1] } });

    actual = mergeWith([], [undefined], identity);
    expect(actual).toEqual([undefined]);
  });

  it('should assign `null` values in array sources when `customizer` returns `undefined`', () => {
    expect(mergeWith([1, 2], [null], noop)).toEqual([null, 2]);
    expect(mergeWith({ a: [1, 2] }, { a: [null, 3] }, noop)).toEqual({
      a: [null, 3],
    });
  });

  it('should clone sources when `customizer` returns `undefined`', () => {
    const source1 = { a: { b: { c: 1 } } };
    const source2 = { a: { b: { d: 2 } } };

    mergeWith({}, source1, source2, noop);
    expect(source1.a.b).toEqual({ c: 1 });
  });

  it('should defer to `customizer` for non `undefined` results', () => {
    const actual = mergeWith({ a: { b: [0, 1] } }, { a: { b: [2] } }, (a, b) =>
      Array.isArray(a) ? a.concat(b) : undefined
    );

    expect(actual).toEqual({ a: { b: [0, 1, 2] } });
  });

  it('should provide `stack` to `customizer`', () => {
    let actual: any;

    mergeWith({}, { a: { b: 2 } }, function () {
      // eslint-disable-next-line
      // @ts-ignore
      // eslint-disable-next-line
      actual = last(arguments);
    });

    expect(actual instanceof Map).toBe(true);
  });

  it('should overwrite primitives with source object clones', () => {
    const actual = mergeWith({ a: 0 }, { a: { b: ['c'] } }, (a, b) => (Array.isArray(a) ? a.concat(b) : undefined));

    expect(actual).toEqual({ a: { b: ['c'] } });
  });

  it('should pop the stack of sources for each sibling property', () => {
    const array = ['b', 'c'];
    const object = { a: ['a'] };
    const source = { a: array, b: array };

    const actual = mergeWith(object, source, (a, b) => (Array.isArray(a) ? a.concat(b) : undefined));

    expect(actual).toEqual({ a: ['a', 'b', 'c'], b: ['b', 'c'] });
  });

  it('should handle symbols correctly', () => {
    const symbol1 = Symbol('symbol1');
    const symbol2 = Symbol('symbol2');

    const value1 = { [symbol1]: { [symbol2]: ['a'] } };
    const value2 = { [symbol1]: { [symbol2]: ['c'] } };

    expect(mergeWith(value1, value2, (a, b) => (Array.isArray(a) ? a.concat(b) : undefined))).toEqual({
      [symbol1]: { [symbol2]: ['a', 'c'] },
    });
  });

  it('should preserve the properties of the target object', () => {
    const symbol1 = Symbol('symbol1');
    const symbol2 = Symbol('symbol2');

    const array1: any = [1, 2, 3];
    // eslint-disable-next-line
    // @ts-ignore
    array1.foo = 1;
    array1[symbol1] = 'a';

    const array2: any = [3, 4, 5, 6, 7];
    array2[symbol2] = 'b';

    const merged = mergeWith({ value: array1 }, { value: array2 }, (targetValue: unknown, sourceValue: unknown) => {
      if (Array.isArray(targetValue) && Array.isArray(sourceValue)) {
        for (const sourceItem of sourceValue) {
          if (!targetValue.find(targetItem => targetItem === sourceItem)) {
            targetValue.push(sourceItem);
          }
        }

        return targetValue;
      }

      return undefined;
    });

    const resultArr: any = [1, 2, 3, 4, 5, 6, 7];
    // eslint-disable-next-line
    // @ts-ignore
    resultArr.foo = 1;
    resultArr[symbol1] = 'a';

    expect(merged).toEqual({ value: resultArr });
    // eslint-disable-next-line
    // @ts-ignore
    expect(merged.value.foo).toEqual(1);
    expect(merged.value[symbol1]).toEqual('a');
  });

  it('should return the target object when no sources are provided', () => {
    const target = { a: 1 };
    expect(mergeWith(target, null, noop)).toBe(target);
    expect(mergeWith(target, undefined, noop)).toBe(target);
    expect(mergeWith(target, 1, noop)).toBe(target);
  });

  it('should work with nullish variables', () => {
    const source = { a: 1 };
    expect(mergeWith(null, source, noop)).toEqual(source);
    expect(mergeWith(undefined, source, noop)).toEqual(source);
    expect(mergeWith(null, undefined, source, noop)).toEqual(source);
    expect(mergeWith(null, undefined, noop)).toEqual({});
    expect(mergeWith(undefined, null, noop)).toEqual({});
  });

  it('should merge array to a null prop', () => {
    const target = { a: null };
    const source = { a: ['abc', '123'] };
    expect(mergeWith(target, source, noop)).toEqual({ a: ['abc', '123'] });
  });

  it('should return an object when the target is a primitive', () => {
    expect(mergeWith(1, null, noop)).toEqual(Object(1));
    expect(mergeWith('a', null, noop)).toEqual(Object('a'));
    expect(mergeWith(true, null, noop)).toEqual(Object(true));
    expect(mergeWith(1, { a: 1 }, noop)).toEqual(Object.assign(1, { a: 1 }));
  });

  it('should respect `null` returned from `customizer`', () => {
    const obj = { prop: null };
    const source = { prop: { foo: 'bar' } };

    expect(
      mergeWith(cloneDeep(obj), cloneDeep(source), targetValue => {
        if (targetValue === null) {
          return null;
        }

        return undefined;
      })
    ).toEqual({ prop: null });
  });

  it('should prevent prototype pollution by skipping __proto__ from source', () => {
    const result = mergeWith(
      { a: 0, ['__proto__']: { polluted: 'no' } },
      { a: 1, ['__proto__']: { polluted: 'yes' } },
      noop
    );
    expect(result).toEqual({ a: 1, ['__proto__']: { polluted: 'no' } });
  });

  it('should handle circular references in source object', () => {
    const source: any = { a: 1 };
    source.circular = source;

    const target = { b: 2 };
    const result = mergeWith(target, source, noop);

    expect(result.a).toBe(1);
    expect(result.b).toBe(2);
    expect(result.circular).toBeDefined();
    expect(result.circular.a).toBe(1);
  });

  it('should handle Arguments objects in both source and target', () => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    function getArgs(..._arg: unknown[]) {
      // eslint-disable-next-line prefer-rest-params
      return arguments;
    }
    const args = getArgs(1, 2, 3);

    // If the source has an Arguments object
    let result = mergeWith({ a: { b: 1 } }, { a: args }, noop);
    expect(result.a).toEqual({ 0: 1, 1: 2, 2: 3, b: 1 });

    // If the target has an Arguments object
    result = mergeWith({ a: args }, { a: { b: 4 } }, noop);
    expect(result.a).toEqual({ 0: 1, 1: 2, 2: 3, b: 4 });
  });

  it('should clone Buffer objects from source', () => {
    if (typeof Buffer === 'undefined') {
      return;
    }

    const buffer = Buffer.from([1, 2, 3]);
    const result = mergeWith({ a: 1 }, { b: buffer }, noop);

    expect(result.b).toBeInstanceOf(Buffer);
    expect(result.b).not.toBe(buffer);
    expect(result.b).toEqual(buffer);
  });

  it('should clone TypedArray from source', () => {
    const typedArray = new Uint8Array([1, 2, 3]);
    const result = mergeWith({ a: 1 }, { b: typedArray }, noop);

    expect(result.b).toBeInstanceOf(Uint8Array);
    expect(result.b).not.toBe(typedArray);
    expect(Array.from(result.b)).toEqual([1, 2, 3]);
  });

  it('should assign source value when target is undefined and preserve target value when source is undefined', () => {
    let result = mergeWith({}, { a: 1 }, noop);
    expect(result.a).toBe(1);

    result = mergeWith({ a: 1 }, { a: undefined }, noop);
    expect(result.a).toBe(1);
  });

  it('should not preserve object properties when nested object is replaced by array', () => {
    const actual = mergeWith({ x: { a: 2 } }, { x: ['1'] }, noop);

    expect(actual.x).toEqual(['1']);
    expect(Object.keys(actual.x)).toEqual(['0']);
    expect((actual.x as any).a).toBeUndefined();
  });

  it('should treat a trailing non-function argument as a source', () => {
    expect(mergeWith({ a: 1 }, { b: 2 })).toEqual({ a: 1, b: 2 });
    expect(mergeWith({}, { a: 1 }, { b: 2 })).toEqual({ a: 1, b: 2 });
    expect(mergeWith({}, { a: 1 }, { b: 2 }, { c: 3 })).toEqual({ a: 1, b: 2, c: 3 });
  });

  it('should deeply merge when customizer is not given', () => {
    const actual = mergeWith({ a: { x: 1, y: 2 }, b: [1, 2] }, { a: { y: 3, z: 4 }, b: [9] });

    expect(actual).toEqual({ a: { x: 1, y: 3, z: 4 }, b: [9, 2] });
  });

  it('should still treat a trailing function as the customizer', () => {
    const actual = mergeWith({ a: 1, b: 2 }, { b: 3, c: 4 }, (objValue: any, srcValue: any) => {
      if (typeof objValue === 'number' && typeof srcValue === 'number') {
        return objValue + srcValue;
      }
    });

    expect(actual).toEqual({ a: 1, b: 5, c: 4 });
  });

  it('should treat a trailing function as the customizer across multiple sources', () => {
    const customizer = vi.fn();
    const actual = mergeWith({ a: 1 }, { b: 2 }, { c: 3 }, customizer);

    expect(actual).toEqual({ a: 1, b: 2, c: 3 });
    expect(customizer).toHaveBeenCalled();
  });

  it('should pass the original target value to `customizer` for typed array sources', () => {
    const targetValue = { b: 1 };
    let receivedTargetValue: unknown;

    mergeWith({ a: targetValue }, { a: new Uint8Array([9]) }, objValue => {
      receivedTargetValue = objValue;
    });

    expect(receivedTargetValue).toBe(targetValue);
  });

  it('should merge each occurrence of a shared source object separately', () => {
    const shared = { c: 3 };

    const actual = mergeWith({ x: { a: 1 }, y: { b: 2 } }, { x: shared, y: shared }, noop);

    expect(actual).toEqual({ x: { a: 1, c: 3 }, y: { b: 2, c: 3 } });
  });
});
