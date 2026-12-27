import type { SerializedOptions } from './types/SerializedOptions.ts';
import { deserializeOptions } from './utils/deserializeOptions.ts';
import { ESToolkitUnpluginError } from '../errors/ESToolkitUnpluginError.ts';
import { createLodashTransformer } from '../lodash/createLodashTransformer.ts';
import { LodashReport } from '../lodash/LodashReport.ts';
import { createSubpathTransformer } from '../subpath/createSubpathTransformer.ts';
import { applyTransformers } from '../transform/applyTransformers.ts';

interface LoaderContext {
  resourcePath: string;
  getOptions(): SerializedOptions;
  callback(error: Error | null, code?: string, map?: unknown): void;
  emitWarning(warning: Error): void;
  emitError(error: Error): void;
}

export default function esToolkitLoader(this: LoaderContext, code: string, map?: unknown) {
  const { transform, include, exclude, checks } = deserializeOptions(this.getOptions());
  const report = new LodashReport();
  const lodashTransformer = createLodashTransformer({ include, exclude, report });
  const transformers = transform?.modularizeImports
    ? [createSubpathTransformer({ include, exclude }), lodashTransformer]
    : [lodashTransformer];

  const output = applyTransformers(transformers, { id: this.resourcePath, code });
  const { errors, warnings } = report.getMessages(checks);

  for (const error of errors) {
    this.emitError(new ESToolkitUnpluginError(error));
  }

  for (const warning of warnings) {
    this.emitWarning(new ESToolkitUnpluginError(warning));
  }

  this.callback(null, output?.code ?? code, output?.map ?? map);
}
