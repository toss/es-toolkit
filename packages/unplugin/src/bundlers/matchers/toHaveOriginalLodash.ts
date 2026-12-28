export function toHaveOriginalLodash(modules: Map<string, string>) {
  const main = modules.get('/src/main.js') ?? '';

  if (!main.includes('_.map(')) {
    return { pass: false, message: () => `expected /src/main.js to call Lodash, but got:\n${main}` };
  }

  if (main.includes('es-toolkit_compat_map') || main.includes('es-toolkit_compat_get')) {
    return { pass: false, message: () => `expected /src/main.js not to import es-toolkit/compat, but got:\n${main}` };
  }

  return { pass: true, message: () => 'expected /src/main.js not to call Lodash' };
}
