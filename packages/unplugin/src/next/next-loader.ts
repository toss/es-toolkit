import type { SerializedOptions } from './types/SerializedOptions.ts';
import { deserializeOptions } from './utils/deserializeOptions.ts';
import { createBuildError } from '../report/createBuildError.ts';
import { formatCompatObject } from '../report/formatCompatObject.ts';
import { formatKeptLodash } from '../report/formatKeptLodash.ts';
import { createTransformer } from '../transform/createTransformer.ts';

interface LoaderContext {
  resourcePath: string;
  getOptions(): SerializedOptions;
  callback(error: Error | null, code?: string, map?: unknown): void;
  emitWarning(warning: Error): void;
  emitError(error: Error): void;
}

const transformerByOptions = new Map<string, ReturnType<typeof createTransformer>>();

export default function esToolkitLoader(this: LoaderContext, code: string, map?: unknown) {
  const options = this.getOptions();
  const key = JSON.stringify(options);
  const transform = transformerByOptions.get(key) ?? createTransformer(deserializeOptions(options));

  transformerByOptions.set(key, transform);

  const id = this.resourcePath;
  const result = transform(code, id, { lodash: true });

  if (result == null) {
    this.callback(null, code, map);
    return;
  }

  const { output, keptLodash, usesCompatObject } = result;
  const { onUnsupported = 'warn' } = options;

  if (keptLodash.length > 0 && onUnsupported === 'error') {
    this.emitError(createBuildError(formatKeptLodash(new Map([[id, keptLodash]]))));
  }

  if (keptLodash.length > 0 && onUnsupported === 'warn') {
    this.emitWarning(createBuildError(formatKeptLodash(new Map([[id, keptLodash]]))));
  }

  if (usesCompatObject && onUnsupported !== 'ignore') {
    this.emitWarning(createBuildError(formatCompatObject([id])));
  }

  this.callback(null, output?.code ?? code, output?.map ?? map);
}
