import type { esToolkit } from '@es-toolkit/unplugin';

type Entry = 'vite' | 'rollup' | 'rolldown' | 'webpack' | 'rspack' | 'rsbuild' | 'esbuild' | 'farm';

export async function loadPlugin<T extends Entry>(entry: T): Promise<(typeof esToolkit)[T]> {
  const module = await import(/* @vite-ignore */ `@es-toolkit/unplugin/${entry}`);

  return module.default;
}
