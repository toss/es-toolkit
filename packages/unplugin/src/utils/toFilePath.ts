export function toFilePath(id: string) {
  return id.replace(/[?#].*$/, '').replaceAll('\\', '/');
}
