import type { SerializedOptions } from './types/SerializedOptions.ts';
import { deserializeOptions } from './utils/deserializeOptions.ts';
import { createLodashTransformer } from '../lodash/createLodashTransformer.ts';
import { LodashReport } from '../lodash/LodashReport.ts';
import { createSubpathTransformer } from '../subpath/createSubpathTransformer.ts';
import { applyTransformers } from '../transform/applyTransformers.ts';
import { createBuildError } from '../utils/createBuildError.ts';

interface LoaderContext {
  resourcePath: string;
  getOptions(): SerializedOptions;
  callback(error: Error | null, code?: string, map?: unknown): void;
  emitWarning(warning: Error): void;
  emitError(error: Error): void;
}

export default function esToolkitLoader(this: LoaderContext, code: string, map?: unknown) {
  const { subpathImports = true, include, exclude, onUnsupported } = deserializeOptions(this.getOptions());
  const report = new LodashReport();
  const lodashTransformer = createLodashTransformer({ include, exclude, report });
  const transformers = subpathImports ? [createSubpathTransformer(), lodashTransformer] : [lodashTransformer];

  const output = applyTransformers(transformers, { id: this.resourcePath, code });
  const { errors, warnings } = report.getMessages(onUnsupported);

  for (const error of errors) {
    this.emitError(createBuildError(error));
  }

  for (const warning of warnings) {
    this.emitWarning(createBuildError(warning));
  }

  this.callback(null, output?.code ?? code, output?.map ?? map);
}
