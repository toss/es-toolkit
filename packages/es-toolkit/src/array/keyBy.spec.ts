import { describe, expect, it } from 'vitest';
import { keyBy } from './keyBy';

describe('keyBy', () => {
  it('should map each element of an array by string key', () => {
    const people = [
      { name: 'mike', age: 20 },
      { name: 'jake', age: 30 },
    ];

    const result = keyBy(people, person => person.name);
    expect(result).toEqual({ mike: { name: 'mike', age: 20 }, jake: { name: 'jake', age: 30 } });
  });

  it('should map each element of an array by number key', () => {
    const people = [
      { name: 'mike', age: 20 },
      { name: 'jake', age: 30 },
    ];

    const result = keyBy(people, person => person.age);
    expect(result).toEqual({ 20: { name: 'mike', age: 20 }, 30: { name: 'jake', age: 30 } });
  });

  it('should map each element of an array by symbol key', () => {
    const id1 = Symbol('id');
    const id2 = Symbol('id');
    const people = [
      { id: id1, name: 'mike', age: 20 },
      { id: id2, name: 'jake', age: 30 },
    ];

    const result = keyBy(people, person => person.id);
    expect(result).toEqual({
      [id1]: { id: id1, name: 'mike', age: 20 },
      [id2]: { id: id2, name: 'jake', age: 30 },
    });
  });

  it('should overwrite the value when encountering the same key', () => {
    const people = [
      { name: 'mike', age: 20 },
      { name: 'mike', age: 30 },
    ];

    const result = keyBy(people, person => person.name);

    expect(result).toEqual({ mike: { name: 'mike', age: 30 } });
  });

  it('should pass index to key-generating function', () => {
    const items = ['a', 'b', 'c'];
    const result = keyBy(items, (item, index) => index);

    expect(result).toEqual({ 0: 'a', 1: 'b', 2: 'c' });
  });

  it('should pass array to key-generating function', () => {
    const items = [10, 20, 30];
    const result = keyBy(items, (item, index, arr) => (item > arr[0] ? 'large' : 'small'));

    expect(result).toEqual({ small: 10, large: 30 });
  });

  it('should handle empty array', () => {
    const people: Array<{ name: string; age: number }> = [];

    const result = keyBy(people, person => person.name);

    expect(result).toEqual({});
  });

  it('should skip unsafe keys like __proto__', () => {
    const people = [
      { name: '__proto__', age: 20 },
      { name: 'mike', age: 30 },
    ];

    const result = keyBy(people, person => person.name);

    expect(result).toEqual({ mike: { name: 'mike', age: 30 } });
    expect(Object.hasOwn(result, '__proto__')).toBe(false);
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
  });
});
