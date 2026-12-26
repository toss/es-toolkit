var cloneDeep = require('lodash/cloneDeep');

module.exports = function () {
  return cloneDeep({ y: [1] });
};
