const _ = require('lodash');
const { pick, flow: compose } = require('lodash');
const omit = require('lodash/omit');

module.exports = function required() {
  return [
    _.sortBy([3, 1, 2]),
    pick({ a: 1, b: 2 }, 'a'),
    compose(Math.abs, String)(-1),
    omit({ a: 1, b: 2 }, 'a'),
    require('lodash').isPlainObject({}),
    'marker:require',
  ];
};
