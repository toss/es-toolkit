import type { ImportReplacement } from './ImportReplacement.ts';
import type { NamespaceArgument } from './NamespaceArgument.ts';

export interface ReplaceImportsOptions {
  sourcePattern: RegExp;
  isNamespace(source: string, name: string): boolean;
  replace(source: string, name: string): ImportReplacement | null;
  replaceModule?(source: string): string | null;
  replaceNamespace?(source: string): ImportReplacement | null;
  isPlaceholder?(source: string, name: string, argument: NamespaceArgument): boolean;
}
