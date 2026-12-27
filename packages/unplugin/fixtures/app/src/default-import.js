import _ from 'lodash';

// The marker is on the same line as code that gets longer, to check the columns of the source map.
export function defaultImport() {
  const users = [{ name: 'a' }, { name: 'b' }];

  return [
    _.isEqual({ a: [1] }, { a: [1] }) ? 'marker:default-import' : 'different',
    _.map(users, 'name'),
    _.map(users, _ => _.name),
    typeof _.debounce(_.noop, 10),
    _.template('<%- text %>')({ text: '<b>' }),
  ];
}
