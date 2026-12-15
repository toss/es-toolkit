/**
 * Returns the 1-based nearest rank of a percentile in a list of `length` elements.
 *
 * `length * percentile` can land just off an integer (`250 * 64.4` is `16100.000000000002`),
 * so a rank within a few ulps of an integer is treated as that integer before rounding up.
 */
export function nearestRank(length: number, percentile: number): number {
  const rank = (length * percentile) / 100;
  const nearest = Math.round(rank);

  return Math.abs(rank - nearest) <= 4 * Number.EPSILON * nearest ? nearest : Math.ceil(rank);
}
