import { expect } from 'vitest';

export function expectOriginalLodash(modules: Map<string, string>) {
  const main = modules.get('/src/main.js')!;

  expect(main).toContain('_.map(');
  expect(main).not.toContain('es-toolkit_compat_map');
  expect(main).not.toContain('es-toolkit_compat_get');
}
