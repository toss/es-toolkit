interface DevServerResult {
  discovered: string[];
  failures: string[];
  logs: string[];
}

export function toHaveNoReload({ discovered, failures, logs }: DevServerResult) {
  const reloads = logs.filter(log => /optimized|reloading/i.test(log));

  if (discovered.length > 0) {
    return {
      pass: false,
      message: () => `expected the first scan to find every import, but not:\n${discovered.join('\n')}`,
    };
  }

  if (failures.length > 0) {
    return { pass: false, message: () => `expected every request to succeed, but got:\n${failures.join('\n')}` };
  }

  if (reloads.length > 0) {
    return { pass: false, message: () => `expected no reload, but got:\n${reloads.join('\n')}` };
  }

  return { pass: true, message: () => 'expected the dev server to reload the page' };
}
