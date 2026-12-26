import { describe, expect, it } from 'vitest';
import { isMatch } from './isMatch';
import { noop } from '../../function/noop';
import { empties } from '../_internal/empties';
import { stubTrue } from '../util/stubTrue';

describe('isMatch', () => {
  it('should handle null correctly', () => {
    expect(isMatch({ a: { b: 1 } }, { a: { b: null } })).toBe(false);
    expect(isMatch({ a: { b: 1 } }, { a: null })).toBe(false);
    expect(isMatch({ a: 1 }, { a: null })).toBe(false);

    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    expect(isMatch({ a: 1 }, null)).toBe(true);

    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    expect(isMatch(null, { a: 1 })).toBe(false);
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    expect(isMatch(null, null)).toBe(true);
  });

  it(`should perform a deep comparison between \`source\` and \`object\``, () => {
    const object = { a: 1, b: 2, c: 3 };

    expect(isMatch(object, { a: 1 })).toBe(true);
    expect(isMatch(object, { b: 2 })).toBe(true);
    expect(isMatch(object, { a: 1, c: 3 })).toBe(true);
    expect(isMatch(object, { c: 3, d: 4 })).toBe(false);
    expect(isMatch({ a: { b: { c: 1, d: 2 }, e: 3 }, f: 4 }, { a: { b: { c: 1 } } })).toBe(true);
  });

  it('should return `false` when nested source primitive does not match object target', () => {
    expect(isMatch({ a: { b: 2 } }, { a: 1 })).toBe(false);
  });

  it(`should match boolean values`, () => {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    expect(isMatch(true, true)).toBe(true);
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    expect(isMatch(false, true)).toBe(false);
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    expect(isMatch(true, false)).toBe(false);
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    expect(isMatch(false, false)).toBe(true);
  });

  it(`should match inherited string keyed \`object\` properties`, () => {
    interface Foo {
      a: number;
      b: number;
    }

    interface FooConstructor {
      new (): Foo;
    }

    const Foo = function Foo(this: Foo) {
      this.a = 1;
    } as any as FooConstructor;

    Foo.prototype.b = 2;

    const object = { a: new Foo() };
    expect(isMatch(object, { a: { b: 2 } })).toBe(true);
  });

  it(`should not match by inherited \`source\` properties`, () => {
    interface Foo {
      a: number;
      b: number;
    }

    interface FooConstructor {
      new (): Foo;
    }

    const Foo = function Foo(this: Foo) {
      this.a = 1;
    } as any as FooConstructor;

    Foo.prototype.b = 2;

    const objects = [{ a: 1 }, { a: 1, b: 2 }];
    const source = new Foo();
    const actual = objects.map(object => isMatch(object, source));
    const expected = objects.map(stubTrue);

    expect(actual).toEqual(expected);
  });

  it(`should compare a variety of \`source\` property values`, () => {
    const object1 = { a: false, b: true, c: '3', d: 4, e: [5], f: { g: 6 } };
    const object2 = { a: 0, b: 1, c: 3, d: '4', e: ['5'], f: { g: '6' } };

    expect(isMatch(object1, object1)).toBe(true);
    expect(isMatch(object2, object1)).toBe(false);
  });

  it(`should match \`-0\` as \`0\``, () => {
    const object1 = { a: -0 };
    const object2 = { a: 0 };

    expect(isMatch(object2, object1)).toBe(true);
    expect(isMatch(object1, object2)).toBe(true);
  });

  it(`should compare functions by reference`, () => {
    const object1 = { a: noop };
    const object2 = { a: () => {} };
    const object3 = { a: {} };

    expect(isMatch(object1, object1)).toBe(true);
    expect(isMatch(object2, object1)).toBe(false);
    expect(isMatch(object3, object1)).toBe(false);
  });

  it(`should work with a function for \`object\``, () => {
    function Foo() {}
    Foo.a = { b: 2, c: 3 };

    expect(isMatch(Foo, { a: { b: 2 } })).toBe(true);
  });

  it(`should work with a function for \`source\``, () => {
    function Foo() {}
    Foo.a = 1;
    Foo.b = function () {};
    Foo.c = 3;

    const objects = [{ a: 1 }, { a: 1, b: Foo.b, c: 3 }];
    const actual = objects.map(object => isMatch(object, Foo));

    expect(actual).toEqual([false, true]);
  });

  it(`should work with a non-plain \`object\``, () => {
    interface Foo {
      a: number;
      b: number;
      c: number;
    }

    interface FooConstructor {
      new (arg: Partial<Foo>): Foo;
    }

    const Foo = function Foo(this: Foo, object: Partial<Foo>) {
      Object.assign(this, object);
    } as any as FooConstructor;

    // eslint-disable-next-line
    // @ts-ignore
    const object = new Foo({ a: new Foo({ b: 2, c: 3 }) });

    expect(isMatch(object, { a: { b: 2 } })).toBe(true);
  });

  it(`should partial match arrays`, () => {
    const objects = [{ a: ['b'] }, { a: ['c', 'd'] }];
    let actual = objects.filter(x => isMatch(x, { a: ['d'] }));

    expect(actual).toEqual([objects[1]]);

    actual = objects.filter(x => isMatch(x, { a: ['b', 'd'] }));
    expect(actual).toEqual([]);

    actual = objects.filter(x => isMatch(x, { a: ['d', 'b'] }));
    expect(actual).toEqual([]);
  });

  it(`should partial match arrays with duplicate values`, () => {
    const objects = [{ a: [1, 2] }, { a: [2, 2] }];
    const actual = objects.filter(x => isMatch(x, { a: [2, 2] }));

    expect(actual).toEqual([objects[1]]);
  });

  it('should partial match arrays of objects', () => {
    const objects = [
      {
        a: [
          { b: 1, c: 2 },
          { b: 4, c: 5, d: 6 },
        ],
      },
      {
        a: [
          { b: 1, c: 2 },
          { b: 4, c: 6, d: 7 },
        ],
      },
    ];

    const actual = objects.filter(x => isMatch(x, { a: [{ b: 1 }, { b: 4, c: 5 }] }));
    expect(actual).toEqual([objects[0]]);
  });

  it(`should partial match maps`, () => {
    const objects = [{ a: new Map() }, { a: new Map() }];
    objects[0].a.set('a', 1);
    objects[1].a.set('a', 1);
    objects[1].a.set('b', 2);

    const map = new Map();
    map.set('b', 2);
    let actual = objects.filter(x => isMatch(x, { a: map }));

    expect(actual).toEqual([objects[1]]);

    map.delete('b');
    actual = objects.filter(x => isMatch(x, { a: map }));

    expect(actual).toEqual(objects);

    map.set('c', 3);
    actual = objects.filter(x => isMatch(x, { a: map }));

    expect(actual).toEqual([]);
  });

  it(`should partial match sets`, () => {
    const objects = [{ a: new Set() }, { a: new Set() }];
    objects[0].a.add(1);
    objects[1].a.add(1);
    objects[1].a.add(2);

    const set = new Set();
    set.add(2);
    let actual = objects.filter(x => isMatch(x, { a: set }));

    expect(actual).toEqual([objects[1]]);

    set.delete(2);
    actual = objects.filter(x => isMatch(x, { a: set }));

    expect(actual).toEqual(objects);

    set.add(3);
    actual = objects.filter(x => isMatch(x, { a: set }));

    expect(actual).toEqual([]);
  });

  it(`should match \`undefined\` values`, () => {
    const objects1 = [{ a: 1 }, { a: 1, b: 1 }, { a: 1, b: undefined }];
    const actual1 = objects1.map(x => isMatch(x, { b: undefined }));
    const expected1 = [false, false, true];

    expect(actual1).toEqual(expected1);

    const objects2 = [{ a: 1 }, { a: 1, b: 1 }, { a: 1, b: undefined }];
    const actual2 = objects2.map(x => isMatch(x, { a: 1, b: undefined }));
    const expected2 = [false, false, true];

    expect(actual2).toEqual(expected2);

    const objects3 = [
      { a: { b: 2 } },
      { a: { b: 2, c: 3 } },
      {
        a: { b: 2, c: undefined },
      },
    ];
    const actual3 = objects3.map(x => isMatch(x, { a: { c: undefined } }));
    const expected3 = [false, false, true];

    expect(actual3).toEqual(expected3);
  });

  it(`should match \`undefined\` values on primitives`, () => {
    const numberProto = Number.prototype;

    // eslint-disable-next-line
    // @ts-ignore
    numberProto.a = 1;
    // eslint-disable-next-line
    // @ts-ignore
    numberProto.b = undefined;

    try {
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-expect-error
      expect(isMatch(1, { b: undefined })).toBe(true);
    } catch (e: any) {
      expect(false, e.message);
    }

    try {
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-expect-error
      expect(isMatch(1, { a: 1, b: undefined })).toBe(true);
    } catch (e: any) {
      expect(false, e.message);
    }

    // eslint-disable-next-line
    // @ts-ignore
    numberProto.a = { b: 1, c: undefined };
    try {
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-expect-error
      expect(isMatch(1, { a: { c: undefined } })).toBe(true);
    } catch (e: any) {
      expect(false, e.message);
    }

    // eslint-disable-next-line
    // @ts-ignore
    delete numberProto.a;
    // eslint-disable-next-line
    // @ts-ignore
    delete numberProto.b;
  });

  it(`should return \`false\` when \`object\` is nullish`, () => {
    // eslint-disable-next-line no-sparse-arrays
    const values = [, null, undefined];
    const expected = values.map(() => false);

    const actual = values.map((value, index) => {
      try {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        return index ? isMatch(value, { a: 1 }) : isMatch(undefined, { a: 1 });
      } catch (e: unknown) {
        /* empty */
      }
    });

    expect(actual).toEqual(expected);
  });

  it(`should return \`true\` when comparing an empty \`source\``, () => {
    const object = { a: 1 };
    const expected = empties.map(stubTrue);

    const actual = empties.map(value => {
      return isMatch(object, value);
    });

    expect(actual).toEqual(expected);
  });

  it(`should return \`true\` when comparing an empty \`source\` to a nullish \`object\``, () => {
    // eslint-disable-next-line no-sparse-arrays
    const values = [, null, undefined];
    const expected = values.map(stubTrue);

    const actual = values.map((value, index) => {
      try {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        return index ? isMatch(value, {}) : isMatch(undefined, {});
      } catch (e: unknown) {
        /* empty */
      }
    });

    expect(actual).toEqual(expected);
  });

  it(`should return \`true\` when comparing a \`source\` of empty arrays and objects`, () => {
    const objects = [
      { a: [1], b: { c: 1 } },
      { a: [2, 3], b: { d: 2 } },
    ];
    const actual = objects.filter(x => isMatch(x, { a: [], b: {} }));

    expect(actual).toEqual(objects);
  });

  it('should return `false` when object matcher has only undefined values for keys', () => {
    expect(
      isMatch(
        {
          label: 'Foo',
          value: 'foo',
        },
        { value: { missingKey: undefined } }
      )
    ).toBe(false);
  });

  it('should not match nested empty object patterns against non-object targets', () => {
    expect(isMatch({ value: 'bar' }, { value: {} })).toBe(false);
    expect(isMatch({ value: 123 }, { value: {} })).toBe(false);
    expect(isMatch({ value: true }, { value: {} })).toBe(false);
    expect(isMatch({ value: null }, { value: {} })).toBe(false);
    expect(isMatch({ value: undefined }, { value: {} })).toBe(false);
    expect(isMatch({ value: [] }, { value: {} })).toBe(false);
    expect(isMatch({ value: new Date(0) }, { value: {} })).toBe(false);
    expect(isMatch({ value: { b: 1 } }, { value: {} })).toBe(true);
  });

  it('should not match nested object patterns against non-plain-object targets', () => {
    expect(isMatch({ value: [1, 2, 3] }, { value: { 0: 1 } })).toBe(false);
    expect(isMatch({ value: /a/ }, { value: { source: 'a' } })).toBe(false);
    expect(isMatch({ value: new String('bar') }, { value: { length: 3 } })).toBe(false);
  });

  it('should match object patterns against primitive targets at the top level', () => {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    expect(isMatch('bar', {})).toBe(true);
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    expect(isMatch('bar', { length: 3 })).toBe(true);
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    expect(isMatch('bar', { 0: 'b' })).toBe(true);
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    expect(isMatch('bar', { length: 4 })).toBe(false);
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    expect(isMatch('bar', { anyKey: undefined })).toBe(false);
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    expect(isMatch(123, { anyKey: undefined })).toBe(false);
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    expect(isMatch(true, { anyKey: undefined })).toBe(false);
  });

  it('should compare nested errors by name and message like lodash', () => {
    const error = new TypeError('x');

    expect(isMatch({ a: new TypeError('x') }, { a: error })).toBe(true);
    expect(isMatch({ a: new TypeError('y') }, { a: error })).toBe(false);
    expect(isMatch({ a: new RangeError('x') }, { a: error })).toBe(false);
    expect(isMatch({ a: { anything: 1 } }, { a: error })).toBe(false);
  });

  it('should compare nested dates by value like lodash', () => {
    const date = new Date('2026-01-01');

    expect(isMatch({ a: new Date('2026-01-01'), b: 1 }, { a: date })).toBe(true);
    expect(isMatch({ a: { b: new Date('2026-01-01') } }, { a: { b: date } })).toBe(true);
    expect(isMatch({ a: [new Date('2026-01-01')] }, { a: [date] })).toBe(true);
    expect(isMatch({ a: new Date('2026-01-02') }, { a: date })).toBe(false);
    expect(isMatch({ a: new Date(NaN) }, { a: new Date(NaN) })).toBe(true);
    expect(isMatch({ a: date.getTime() }, { a: date })).toBe(false);
    expect(isMatch({ a: {} }, { a: date })).toBe(false);
    expect(isMatch({ a: null }, { a: date })).toBe(false);
  });

  it('should compare nested regular expressions by source and flags like lodash', () => {
    expect(isMatch({ a: /x/gi }, { a: /x/gi })).toBe(true);
    expect(isMatch({ a: /x/g }, { a: /x/i })).toBe(false);
    expect(isMatch({ a: /y/ }, { a: /x/ })).toBe(false);
    expect(isMatch({ a: { source: 'x', flags: '' } }, { a: /x/ })).toBe(false);
  });
});
