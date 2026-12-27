import type { Subpath } from './Subpath.ts';

export interface Manifest {
  entries: Map<string, Map<string, Subpath>>;
  compatNameByLowerCase: Map<string, string>;
}
