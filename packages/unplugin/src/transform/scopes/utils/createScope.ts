import type { Scope } from '../types/Scope.ts';

export function createScope(parent: Scope | null): Scope {
  return { parent, bindingByName: new Map() };
}
