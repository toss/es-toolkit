export function createLocalName(name: string, usedNames: ReadonlySet<string>) {
  const base = `__esToolkit_${name}`;
  let localName = base;

  for (let i = 1; usedNames.has(localName); i++) {
    localName = `${base}_${i}`;
  }

  return localName;
}
