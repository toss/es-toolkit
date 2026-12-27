import { expect } from 'vitest';

interface DevServerResult {
  discovered: string[];
  failures: string[];
  logs: string[];
}

export function expectNoReload({ discovered, failures, logs }: DevServerResult) {
  expect(discovered).toEqual([]);
  expect(failures).toEqual([]);
  expect(logs.filter(log => /optimized|reloading/i.test(log))).toEqual([]);
}
