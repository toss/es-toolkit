import _ from 'lodash';

export function sortPoints(points) {
  return _.chain(points).sortBy().value();
}
