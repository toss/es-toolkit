import { describe, expect, it } from 'vitest';
import { dropRightWhile } from './dropRightWhile';
import { args } from '../_internal/args';
import { slice } from '../_internal/slice';

/**
 * @see https://github.com/lodash/lodash/blob/6a2cc1dfcf7634fea70d1bc5bd22db453df67b42/test/dropRightWhile.spec.js
 */
describe('dropRightWhile', () => {
  const array = [1, 2, 3, 4];

  const objects = [
    { a: 0, b: 0, 0: 0, [Symbol.for('a')]: 0 },
    { a: 1, b: 1, 0: 1, [Symbol.for('a')]: 1 },
    { a: 2, b: 2, 0: 2, [Symbol.for('a')]: 2 },
  ];

  it('should drop elements while `predicate` returns truthy', function () {
    const actual = dropRightWhile(array, function (n) {
      return n > 2;
    });

    expect(actual).toEqual([1, 2]);
  });

  it('should provide correct `predicate` arguments', function () {
    let args;

    dropRightWhile(array, function () {
      // eslint-disable-next-line prefer-rest-params
      args = slice.call(arguments);
    });

    expect(args).toEqual([4, 3, array]);
  });

  it('should work with `_.matches` shorthands', function () {
    expect(dropRightWhile(objects, { b: 2 })).toEqual(objects.slice(0, 2));
  });

  it('should work with `_.matchesProperty` shorthands', function () {
    expect(dropRightWhile(objects, ['b', 2])).toEqual(objects.slice(0, 2));
    expect(dropRightWhile(objects, [0, 2])).toEqual(objects.slice(0, 2));
    expect(dropRightWhile(objects, [Symbol.for('a'), 2])).toEqual(objects.slice(0, 2));
  });

  it('should work with `_.property` shorthands', function () {
    expect(dropRightWhile(objects, 'b')).toEqual(objects.slice(0, 1));
    expect(dropRightWhile(objects, 0)).toEqual(objects.slice(0, 1));
    expect(dropRightWhile(objects, Symbol.for('a'))).toEqual(objects.slice(0, 1));
  });

  it('should return an empty array when the collection is null or undefined', () => {
    expect(dropRightWhile(null, () => true)).toEqual([]);
    expect(dropRightWhile(undefined, () => true)).toEqual([]);
  });

  it('should return an empty array when the collection is not array-like', () => {
    // @ts-expect-error - invalid argument
    expect(dropRightWhile(1, () => true)).toEqual([]);
    // @ts-expect-error - invalid argument
    expect(dropRightWhile(true, () => true)).toEqual([]);
  });

  it('should support array-like', () => {
    expect(dropRightWhile({ 0: 1, 1: 2, 2: 3, length: 3 }, i => i > 1)).toEqual([1]);
    expect(dropRightWhile('123', i => Number(i) > 1)).toEqual(['1']);
    expect(dropRightWhile(args, i => i > 1)).toEqual([1]);
  });

  it('should use identity function when no predicate is provided', () => {
    expect(dropRightWhile([1, 2, 0, 3])).toEqual([1, 2, 0]);
    expect(dropRightWhile(['hello', '', 'world'])).toEqual(['hello', '']);
  });

  it('should work with no predicate (uses identity)', () => {
    expect(dropRightWhile([1, 2, 3, 4])).toEqual([]);
    expect(dropRightWhile([1, 2, 3, 0])).toEqual([1, 2, 3, 0]);
    expect(dropRightWhile([false, 0, null, undefined, ''])).toEqual([false, 0, null, undefined, '']);
  });
  it('should treat a boolean `predicate` as a property shorthand like lodash', () => {
    // lodash's `baseIteratee` falls through to `property` for any non-function,
    // non-object value, so `true` and `false` read the `'true'` and `'false'` keys.
    // @ts-expect-error - lodash accepts a boolean shorthand
    expect(dropRightWhile([1, 2, 3], true)).toEqual([1, 2, 3]);
    // @ts-expect-error - lodash accepts a boolean shorthand
    expect(dropRightWhile([{ true: 1 }, { true: 0 }], true)).toEqual([{ true: 1 }, { true: 0 }]);
    // @ts-expect-error - lodash accepts a boolean shorthand
    expect(dropRightWhile([{ false: 1 }], false)).toEqual([]);
  });
  it('should treat a `null` predicate as `identity` like lodash', () => {
    // lodash's `baseIteratee` returns `identity` for `null`, while a default
    // parameter only covers `undefined`.
    // @ts-expect-error - lodash accepts a nullish shorthand
    expect(dropRightWhile([1, 2, 0], null)).toEqual([1, 2, 0]);
    // @ts-expect-error - lodash accepts a nullish shorthand
    expect(dropRightWhile([0, 1, 2], null)).toEqual([0]);
    expect(dropRightWhile([0, 1, 2], undefined)).toEqual([0]);
  });

  it('should treat sparse array holes as `undefined`', () => {
    // eslint-disable-next-line no-sparse-arrays
    const array = [1, , 3];
    const result = dropRightWhile(array, value => value === 3);

    expect(result).toStrictEqual([1, undefined]);
  });
});
