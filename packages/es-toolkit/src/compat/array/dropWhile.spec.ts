import { describe, expect, it } from 'vitest';
import { dropWhile } from './dropWhile';
import { args } from '../_internal/args';
import { slice } from '../_internal/slice';

/**
 * @see https://github.com/lodash/lodash/blob/6a2cc1dfcf7634fea70d1bc5bd22db453df67b42/test/dropWhile.spec.js
 */
describe('dropWhile', () => {
  const array = [1, 2, 3, 4];

  const objects = [
    { a: 2, b: 2, 0: 2, [Symbol.for('a')]: 2 },
    { a: 1, b: 1, 0: 1, [Symbol.for('a')]: 1 },
    { a: 0, b: 0, 0: 0, [Symbol.for('a')]: 0 },
  ];

  it('should drop elements while `predicate` returns truthy', function () {
    const actual = dropWhile(array, function (n) {
      return n < 3;
    });

    expect(actual).toEqual([3, 4]);
  });

  it('should provide correct `predicate` arguments', function () {
    let args;

    dropWhile(array, function () {
      // eslint-disable-next-line prefer-rest-params
      args = slice.call(arguments);
    });

    expect(args).toEqual([1, 0, array]);
  });

  it('should work with `_.matches` shorthands', function () {
    expect(dropWhile(objects, { b: 2 })).toEqual(objects.slice(1));
  });

  it('should work with `_.matchesProperty` shorthands', function () {
    expect(dropWhile(objects, ['b', 2])).toEqual(objects.slice(1));
    expect(dropWhile(objects, [0, 2])).toEqual(objects.slice(1));
    expect(dropWhile(objects, [Symbol.for('a'), 2])).toEqual(objects.slice(1));
  });

  it('should work with `_.property` shorthands', function () {
    expect(dropWhile(objects, 'b')).toEqual(objects.slice(2));
    expect(dropWhile(objects, 0)).toEqual(objects.slice(2));
    expect(dropWhile(objects, Symbol.for('a'))).toEqual(objects.slice(2));
  });

  it('should return an empty array when the collection is null or undefined', () => {
    expect(dropWhile(null, () => true)).toEqual([]);
    expect(dropWhile(undefined, () => true)).toEqual([]);
  });

  it('should return an empty array when the collection is not array-like', () => {
    // @ts-expect-error - invalid argument
    expect(dropWhile(1, () => true)).toEqual([]);
    // @ts-expect-error - invalid argument
    expect(dropWhile(true, () => true)).toEqual([]);
  });

  it('should support array-like', () => {
    expect(dropWhile({ 0: 1, 1: 2, 2: 3, length: 3 }, n => n < 3)).toEqual([3]);
    expect(dropWhile('123', n => Number(n) < 3)).toEqual(['3']);
    expect(dropWhile(args, n => n < 3)).toEqual([3]);
  });

  it('should use identity function when no predicate is provided', () => {
    expect(dropWhile([1, 2, 0, 3])).toEqual([0, 3]);
    expect(dropWhile(['hello', 'world', '', 'test'])).toEqual(['', 'test']);
  });

  it('should work with no predicate (uses identity)', () => {
    expect(dropWhile([1, 2, 3, 4])).toEqual([]);
    expect(dropWhile([1, 2, 3, 0])).toEqual([0]);
    expect(dropWhile([false, 0, null, undefined, ''])).toEqual([false, 0, null, undefined, '']);
  });
  it('should treat a boolean `predicate` as a property shorthand like lodash', () => {
    // lodash's `baseIteratee` falls through to `property` for any non-function,
    // non-object value, so `true` and `false` read the `'true'` and `'false'` keys.
    // @ts-expect-error - lodash accepts a boolean shorthand
    expect(dropWhile([1, 2, 3], true)).toEqual([1, 2, 3]);
    // @ts-expect-error - lodash accepts a boolean shorthand
    expect(dropWhile([{ true: 1 }, { true: 0 }], true)).toEqual([{ true: 0 }]);
    // @ts-expect-error - lodash accepts a boolean shorthand
    expect(dropWhile([{ false: 1 }], false)).toEqual([]);
  });
  it('should treat a `null` predicate as `identity` like lodash', () => {
    // lodash's `baseIteratee` returns `identity` for `null`, while a default
    // parameter only covers `undefined`.
    // @ts-expect-error - lodash accepts a nullish shorthand
    expect(dropWhile([0, 1, 2], null)).toEqual([0, 1, 2]);
    // @ts-expect-error - lodash accepts a nullish shorthand
    expect(dropWhile([1, 2, 0], null)).toEqual([0]);
    expect(dropWhile([1, 2, 0], undefined)).toEqual([0]);
  });

  it('should treat sparse array holes as `undefined`', () => {
    // eslint-disable-next-line no-sparse-arrays
    const array = [1, , 3];
    const result = dropWhile(array, value => value === 1);

    expect(result).toStrictEqual([undefined, 3]);
  });
});
