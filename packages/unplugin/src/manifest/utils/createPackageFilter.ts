import { createRequire } from 'node:module';
import path from 'node:path';

export function createPackageFilter(packageDirectory: string) {
  const resultByDirectory = new Map<string, boolean>();

  return function usesPackage(file: string) {
    const directory = path.dirname(file);
    const result = resultByDirectory.get(directory) ?? resolvesTo(packageDirectory, file);

    resultByDirectory.set(directory, result);

    return result;
  };
}

function resolvesTo(packageDirectory: string, file: string) {
  try {
    return createRequire(file)
      .resolve('es-toolkit')
      .startsWith(packageDirectory + path.sep);
  } catch {
    // Bundlers also transform files that are not on the disk, such as `virtual-module:/src/App.vue`.
    return true;
  }
}
