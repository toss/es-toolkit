import type { FilePattern, Options } from '../options.ts';

/** A RegExp or a glob, written as JSON. */
type SerializedPattern = string | { source: string; flags: string };

/** The options of the plugin in the form that Turbopack passes to a loader, which can only hold JSON values. */
export type SerializedOptions = {
  subpathImports?: boolean;
  include?: SerializedPattern[];
  exclude?: SerializedPattern[];
  excludeFunctions?: string[];
  onUnsupported?: 'warn' | 'error' | 'ignore';
};

/**
 * Converts the options to JSON values.
 */
export function serializeOptions(options: Options): SerializedOptions {
  const { subpathImports, include, exclude, excludeFunctions, onUnsupported } = options;

  return {
    ...(subpathImports !== undefined && { subpathImports }),
    ...(include !== undefined && { include: serializePatterns(include) }),
    ...(exclude !== undefined && { exclude: serializePatterns(exclude) }),
    ...(excludeFunctions !== undefined && { excludeFunctions: [...excludeFunctions] }),
    ...(onUnsupported !== undefined && { onUnsupported }),
  };
}

/**
 * Restores the options from JSON values.
 */
export function deserializeOptions({ include, exclude, ...options }: SerializedOptions): Options {
  return { ...options, include: include?.map(deserializePattern), exclude: exclude?.map(deserializePattern) };
}

function serializePatterns(patterns: FilePattern | readonly FilePattern[]): SerializedPattern[] {
  const list = typeof patterns === 'string' || patterns instanceof RegExp ? [patterns] : patterns;

  return list.map(pattern =>
    typeof pattern === 'string' ? pattern : { source: pattern.source, flags: pattern.flags }
  );
}

function deserializePattern(pattern: SerializedPattern): FilePattern {
  return typeof pattern === 'string' ? pattern : new RegExp(pattern.source, pattern.flags);
}
