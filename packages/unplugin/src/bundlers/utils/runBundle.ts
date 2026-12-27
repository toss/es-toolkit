import { execFileSync } from 'node:child_process';

export function runBundle(file: string) {
  const stdout = execFileSync(process.execPath, [file], { encoding: 'utf8' });

  // The fixture prints JSON on the last line. The runtime of Farm may print notices before it.
  return JSON.parse(stdout.trim().split('\n').at(-1)!);
}
