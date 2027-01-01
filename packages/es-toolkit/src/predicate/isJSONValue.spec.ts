import { describe, expect, it } from 'vitest';
import { isJSONArray, isJSONObject, isJSONValue } from './isJSONValue.ts';

describe('isJSONValue', () => {
  it('should return true for null', () => {
    expect(isJSONValue(null)).toBe(true);
  });

  it('should return true for a valid JSON object', () => {
    expect(isJSONValue({ key: 'value' })).toBe(true);
    expect(
      isJSONValue({
        nested: { boolean: true, array: [1, 2, 3], string: 'test', null: null },
      })
    ).toBe(true);
  });

  it('should return true for a valid JSON array', () => {
    expect(isJSONValue([1, 2, 3])).toBe(true);
    expect(isJSONValue(['string', 42, null, true])).toBe(true);
  });

  it('should return true for valid JSON primitive types', () => {
    expect(isJSONValue('Hello')).toBe(true);
    expect(isJSONValue(42)).toBe(true);
    expect(isJSONValue(true)).toBe(true);
  });

  it('should return false for circular references', () => {
    const object: Record<string, unknown> = { name: 'test' };
    object.self = object;
    expect(isJSONValue(object)).toBe(false);
    expect(isJSONObject(object)).toBe(false);

    const array: unknown[] = [1];
    array.push(array);
    expect(isJSONValue(array)).toBe(false);
    expect(isJSONArray(array)).toBe(false);

    const parent: Record<string, unknown> = {};
    parent.children = [{ parent }];
    expect(isJSONValue(parent)).toBe(false);
  });

  it('should check values nested deeper than 1000 levels', () => {
    let deep: unknown = 1;
    for (let i = 0; i < 1500; i++) {
      deep = i % 2 === 0 ? [deep] : { value: deep };
    }
    expect(isJSONValue(deep)).toBe(true);

    const cycle: unknown[] = [];
    let chain: unknown = cycle;
    for (let i = 0; i < 1500; i++) {
      chain = [chain];
    }
    cycle.push(chain);
    expect(isJSONValue(chain)).toBe(false);
  });

  it('should return true for a shared reference that is not circular', () => {
    const shared = { value: 1 };
    expect(isJSONValue({ a: shared, b: shared })).toBe(true);
    expect(isJSONValue([shared, [shared]])).toBe(true);
  });

  it('should return false for invalid JSON values', () => {
    expect(isJSONValue(undefined)).toBe(false);
    expect(isJSONValue(() => {})).toBe(false);
    expect(isJSONValue(new Date())).toBe(false);
    expect(isJSONValue(/regex/)).toBe(false);
    expect(isJSONValue(Symbol('symbol'))).toBe(false);
  });

  it('should return false for numbers that JSON cannot represent', () => {
    expect(isJSONValue(NaN)).toBe(false);
    expect(isJSONValue(Infinity)).toBe(false);
    expect(isJSONValue(-Infinity)).toBe(false);
    expect(isJSONValue([1, NaN])).toBe(false);
    expect(isJSONValue({ value: Infinity })).toBe(false);
  });
});

describe('isJSONArray', () => {
  it('should return true for valid JSON arrays', () => {
    expect(isJSONArray([1, 2, 3])).toBe(true);
    expect(isJSONArray(['string', null, true])).toBe(true);
    expect(isJSONArray([{ key: 'value' }, [1, 2], null])).toBe(true);
    expect(isJSONArray([])).toBe(true);
  });

  it('should return false for invalid JSON arrays', () => {
    expect(isJSONArray('not an array')).toBe(false);
    expect(isJSONArray(123)).toBe(false);
    expect(isJSONArray(null)).toBe(false);
    expect(isJSONArray(undefined)).toBe(false);
    expect(isJSONArray({})).toBe(false);
    expect(isJSONArray([1, 2, () => {}])).toBe(false);
    expect(isJSONArray([1, 2, new Date()])).toBe(false);
  });
});

describe('isJSONObject', () => {
  it('isJSONObject should return true for valid JSON objects', () => {
    expect(isJSONObject({ a: 1, b: 'es-toolkit' })).toBe(true);
    expect(isJSONObject({})).toBe(true);
    expect(isJSONObject({ nested: { boolean: true, array: [1, 2, 3], string: 'test', null: null } })).toBe(true);
  });

  it('isJSONObject should return false for not valid value', () => {
    expect(isJSONObject(null)).toBe(false);
    expect(isJSONObject(undefined)).toBe(false);
    expect(isJSONObject('string')).toBe(false);
    expect(isJSONObject(123)).toBe(false);
    expect(isJSONObject(true)).toBe(false);
    expect(isJSONObject([1, 2, 3])).toBe(false);
    expect(isJSONObject({ date: new Date() })).toBe(false);
    expect(isJSONObject({ func: () => {} })).toBe(false);
    expect(isJSONObject({ regexp: /test/ })).toBe(false);
    expect(isJSONObject({ undefinedProperty: undefined })).toBe(false);
    expect(isJSONObject({ symbolProperty: Symbol('test') })).toBe(false);
    expect(isJSONObject({ nested: { a: function* () {} } })).toBe(false);
  });

  it('isJSONObject should return false when key is not a string', () => {
    expect(isJSONObject({ [Symbol('a')]: 'a' })).toBe(false);
  });
});
