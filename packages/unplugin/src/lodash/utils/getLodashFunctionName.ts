export function getLodashFunctionName(source: string, nameByPackageName: Map<string, string>) {
  const subpath = /^lodash(?:-es)?\/(\w+)(?:\.js)?$/.exec(source);

  if (subpath != null) {
    return subpath[1];
  }

  return nameByPackageName.get(source) ?? null;
}
