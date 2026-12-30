import { promisify } from 'node:util';
import type { Compiler as WebpackCompiler } from 'webpack';
import type { Compiler as RspackCompiler } from '@rspack/core';

export async function runCompiler(compiler: WebpackCompiler | RspackCompiler) {
  const stats = await promisify((compiler as WebpackCompiler).run.bind(compiler))();

  // The persistent cache is written when the compiler closes.
  await promisify((compiler as WebpackCompiler).close.bind(compiler))();

  const { errors = [], warnings = [] } = stats!.toJson();

  return {
    errors: errors.map(({ message }) => message),
    warnings: warnings.map(({ message }) => message),
  };
}
