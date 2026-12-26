import { describe, expect, it } from 'vitest';
import _ from 'es-toolkit/compat';

describe('toolkit', () => {
  it('should use `_` as the placeholder of `bind`', () => {
    function greet(this: { user: string }, greeting: string, punctuation: string) {
      return `${greeting} ${this.user}${punctuation}`;
    }

    const bound = _.bind(greet, { user: 'fred' }, _, '!');

    expect(_.bind.placeholder).toBe(_);
    expect(bound('hi')).toBe('hi fred!');
  });

  it('should use `_` as the placeholder of `bindKey`', () => {
    const object = {
      user: 'fred',
      greet(greeting: string, punctuation: string) {
        return `${greeting} ${this.user}${punctuation}`;
      },
    };

    const bound = _.bindKey(object, 'greet', _, '!');

    expect(_.bindKey.placeholder).toBe(_);
    expect(bound('hi')).toBe('hi fred!');
  });

  it('should use `_` as the placeholder of `curry`', () => {
    const curried = _.curry((a: number, b: number, c: number) => [a, b, c]);

    expect(_.curry.placeholder).toBe(_);
    expect(curried(1)(_, 3)(2)).toEqual([1, 2, 3]);
    expect(curried).toHaveProperty('placeholder', _);
    expect(curried(1)).toHaveProperty('placeholder', _);
  });

  it('should use `_` as the placeholder of `curryRight`', () => {
    const curried = _.curryRight((a: number, b: number, c: number) => [a, b, c]);

    expect(_.curryRight.placeholder).toBe(_);
    expect(curried(3)(1, _)(2)).toEqual([1, 2, 3]);
    expect(curried).toHaveProperty('placeholder', _);
    expect(curried(3)).toHaveProperty('placeholder', _);
  });

  it('should use `_` as the placeholder of `partial`', () => {
    const greet = (greeting: string, name: string) => `${greeting} ${name}`;

    expect(_.partial.placeholder).toBe(_);
    expect(_.partial(greet, _, 'fred')('hi')).toBe('hi fred');
  });

  it('should use `_` as the placeholder of `partialRight`', () => {
    const greet = (greeting: string, name: string) => `${greeting} ${name}`;

    expect(_.partialRight.placeholder).toBe(_);
    expect(_.partialRight(greet, 'hi', _)('fred')).toBe('hi fred');
  });
});
