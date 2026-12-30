export function hasSource(code: string, sourcePattern: RegExp) {
  for (const [, text] of code.matchAll(/['"`]([^'"`]*)/g)) {
    if (sourcePattern.test(text)) {
      return true;
    }
  }

  return false;
}
