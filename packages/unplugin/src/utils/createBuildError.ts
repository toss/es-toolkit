export function createBuildError(message: string) {
  const error = new Error(message);
  // Bundlers print the stack, which would only point into this plugin.
  error.stack = undefined;

  return error;
}
