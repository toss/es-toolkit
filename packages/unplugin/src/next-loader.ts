import { createMessage, describeCompatObject, describeKeptLodash } from './core/report.ts';
import { deserializeOptions, type SerializedOptions } from './core/serialize.ts';
import { createTransformer, type Transformer } from './core/transformer.ts';

/** The parts of the webpack loader context that Turbopack provides. */
interface LoaderContext {
  resourcePath: string;
  getOptions(): SerializedOptions;
  callback(error: Error | null, code?: string, map?: unknown): void;
  emitWarning(warning: Error): void;
  emitError(error: Error): void;
}

const transformers = new Map<string, Transformer>();

/**
 * Rewrites a module as a webpack loader, because Turbopack runs loaders but not bundler plugins.
 *
 * `withEsToolkit` of `@es-toolkit/unplugin/next` adds it to the Next.js config. Do not add it on your own.
 */
export default function esToolkitLoader(this: LoaderContext, code: string, map?: unknown): void {
  const serialized = this.getOptions();
  const { onUnsupported = 'warn' } = serialized;
  const key = JSON.stringify(serialized);
  let transformer = transformers.get(key);

  if (transformer == null) {
    transformer = createTransformer(deserializeOptions(serialized));
    transformers.set(key, transformer);
  }

  const id = this.resourcePath;
  const result = transformer(code, id, { lodash: true });

  // A loader does not know when the build ends, so it reports each file on its own.
  if (result != null && onUnsupported !== 'ignore') {
    if (result.keptLodash.length > 0) {
      const error = createMessage(describeKeptLodash(new Map([[id, result.keptLodash]])));

      if (onUnsupported === 'error') {
        this.emitError(error);
      } else {
        this.emitWarning(error);
      }
    }

    if (result.usesCompatObject) {
      this.emitWarning(createMessage(describeCompatObject([id])));
    }
  }

  if (result?.output != null) {
    this.callback(null, result.output.code, result.output.map);
  } else {
    this.callback(null, code, map);
  }
}
