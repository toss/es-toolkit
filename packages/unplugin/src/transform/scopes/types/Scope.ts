import type { Binding } from './Binding.ts';

export interface Scope {
  parent: Scope | null;
  bindingByName: Map<string, Binding>;
}
