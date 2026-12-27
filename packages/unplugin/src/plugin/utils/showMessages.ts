import { ESToolkitUnpluginError } from '../../errors/ESToolkitUnpluginError.ts';

export function showMessages(context: any, { errors, warnings }: { errors: string[]; warnings: string[] }) {
  const compilation = context.getNativeBuildContext?.()?.compilation;

  if (compilation != null) {
    compilation.errors.push(...errors.map(x => new ESToolkitUnpluginError(x)));
    compilation.warnings.push(...warnings.map(x => new ESToolkitUnpluginError(x)));
    return;
  }

  for (const warning of warnings) {
    if (context.warn != null) {
      context.warn(warning);
    } else {
      console.warn(warning);
    }
  }

  if (errors.length === 0) {
    return;
  }

  context.error?.(errors.join('\n'));
  throw new ESToolkitUnpluginError(errors.join('\n'));
}
