import type { Manifest } from '../../manifest/types/Manifest.ts';

export function getLodashFunctionName(source: string, { compatNameByLowerCase }: Manifest) {
  const subpath = /^lodash(?:-es)?\/(\w+)(?:\.js)?$/.exec(source);

  if (subpath != null) {
    return subpath[1];
  }

  const packageName = /^lodash\.(\w+)$/.exec(source);

  if (packageName != null) {
    return compatNameByLowerCase.get(packageName[1]) ?? null;
  }

  return null;
}
