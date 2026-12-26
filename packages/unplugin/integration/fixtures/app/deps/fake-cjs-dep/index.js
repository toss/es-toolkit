'use strict';

var get = require('lodash/get');
var cloneDeep = require('lodash.clonedeep');
var lodash_1 = require('lodash');

module.exports = function () {
  return [get({ x: 1 }, 'x'), cloneDeep({ y: [1] }), (0, lodash_1.flatten)([[1], 2]), 'marker:cjs-dep'];
};
