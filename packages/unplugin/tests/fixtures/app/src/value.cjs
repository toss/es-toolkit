const _ = require('lodash');

module.exports = () => ['last', 'head'].map(name => _[name]([1, 2]));
