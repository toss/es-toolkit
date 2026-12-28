import _ from 'lodash';

const list = (...args) => args;
const object = { list };

export function placeholder() {
  return [
    _.partial(list, _, 2)(1, 3),
    _.partialRight(list, _, 3)(1, 2),
    _.curry((a, b, c) => [a, b, c])(_, 2)(1)(3),
    _.curryRight((a, b, c) => [a, b, c])(3)(1, _)(2),
    _.bind(list, null, _, 2)(1),
    _.bindKey(object, 'list', _, 2)(1),
  ];
}
