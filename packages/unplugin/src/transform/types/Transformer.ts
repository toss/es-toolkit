import type { SourceMap } from 'magic-string';
import type { Module } from '../../types/Module.ts';

export type Transformer = (module: Module) => { code: string; map: SourceMap } | null;
