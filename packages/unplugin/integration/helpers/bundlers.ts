import { execFileSync } from 'node:child_process';
import path from 'node:path';
import type { esToolkit, Options } from '@es-toolkit/unplugin';

const ROOT = path.resolve(import.meta.dirname, '..');

export interface BuildInput {
  /** The directory of the app. */
  root: string;
  /** The entry file, relative to `root`. */
  entry: string;
  /** The options of the plugin, or `false` to build without the plugin. */
  options: Options | false;
}

export interface BuildOutput {
  /** The bundle. A source map is next to it. */
  file: string;
  /** Warnings that the bundler showed. */
  warnings: string[];
}

type Entry = 'vite' | 'rollup' | 'rolldown' | 'webpack' | 'rspack' | 'rsbuild' | 'esbuild' | 'farm';

/**
 * Loads an entry point from the built package.
 */
export async function loadPlugin<K extends Entry>(name: K): Promise<(typeof esToolkit)[K]> {
  const module = await import(/* @vite-ignore */ `@es-toolkit/unplugin/${name}`);
  return module.default;
}

function outputDirectory({ root, options }: BuildInput): string {
  return path.join(root, options === false ? 'out-original' : 'out');
}

export async function buildWithEsbuild(input: BuildInput): Promise<BuildOutput> {
  const { build } = await import('esbuild');
  const plugin = await loadPlugin('esbuild');
  const file = path.join(outputDirectory(input), 'out.mjs');
  const { warnings } = await build({
    entryPoints: [path.join(input.root, input.entry)],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: file,
    sourcemap: true,
    logLevel: 'silent',
    plugins: input.options !== false ? [plugin(input.options)] : [],
  });

  return { file, warnings: warnings.map(({ text }) => text) };
}

export async function buildWithRollup(input: BuildInput): Promise<BuildOutput> {
  const { rollup } = await import('rollup');
  const { default: commonjs } = await import('@rollup/plugin-commonjs');
  const { nodeResolve } = await import('@rollup/plugin-node-resolve');
  const plugin = await loadPlugin('rollup');
  const file = path.join(outputDirectory(input), 'out.mjs');
  const warnings: string[] = [];
  const bundle = await rollup({
    input: path.join(input.root, input.entry),
    onwarn: ({ message }) => warnings.push(message),
    plugins: [input.options !== false && plugin(input.options), nodeResolve(), commonjs()],
  });

  await bundle.write({ file, format: 'es', sourcemap: true });

  return { file, warnings };
}

export async function buildWithRolldown(input: BuildInput): Promise<BuildOutput> {
  const { rolldown } = await import('rolldown');
  const plugin = await loadPlugin('rolldown');
  const file = path.join(outputDirectory(input), 'out.mjs');
  const warnings: string[] = [];
  const bundle = await rolldown({
    cwd: input.root,
    input: input.entry,
    platform: 'node',
    onLog: (_, { message }) => warnings.push(message),
    plugins: [input.options !== false && plugin(input.options)],
  });

  await bundle.write({ file, format: 'es', sourcemap: true });

  return { file, warnings };
}

export async function buildWithVite(input: BuildInput): Promise<BuildOutput> {
  const { build, createLogger } = await import('vite');
  const plugin = await loadPlugin('vite');
  const directory = outputDirectory(input);
  const warnings: string[] = [];
  const logger = createLogger('silent');

  logger.warn = message => warnings.push(message);
  await build({
    root: input.root,
    configFile: false,
    logLevel: 'silent',
    customLogger: logger,
    plugins: [input.options !== false && plugin(input.options)],
    ssr: { noExternal: true },
    build: {
      ssr: input.entry,
      outDir: directory,
      sourcemap: true,
      minify: false,
      rollupOptions: { output: { entryFileNames: 'out.mjs', format: 'es' } },
    },
  });

  return { file: path.join(directory, 'out.mjs'), warnings };
}

export async function buildWithWebpack(input: BuildInput): Promise<BuildOutput> {
  const { default: webpack } = await import('webpack');
  const plugin = await loadPlugin('webpack');
  const directory = outputDirectory(input);
  const compiler = webpack({
    ...webpackOptions(input, directory),
    plugins: input.options !== false ? [plugin(input.options)] : [],
  });

  return runCompiler(compiler!, directory);
}

export async function buildWithRspack(input: BuildInput): Promise<BuildOutput> {
  const { rspack } = await import('@rspack/core');
  const plugin = await loadPlugin('rspack');
  const directory = outputDirectory(input);
  const compiler = rspack({
    ...webpackOptions(input, directory),
    plugins: input.options !== false ? [plugin(input.options)] : [],
  });

  return runCompiler(compiler, directory);
}

function webpackOptions({ root, entry }: BuildInput, directory: string) {
  return {
    mode: 'production' as const,
    context: root,
    entry: path.join(root, entry),
    target: 'node' as const,
    devtool: 'source-map' as const,
    optimization: { minimize: false },
    output: { path: directory, filename: 'out.mjs', module: true },
  };
}

interface Stats {
  toJson(): { errors?: Array<{ message: string }>; warnings?: Array<{ message: string }> };
}

interface Compiler {
  run(callback: (error: Error | null, stats?: Stats) => void): void;
}

async function runCompiler(compiler: Compiler, directory: string): Promise<BuildOutput> {
  const stats = await new Promise<Stats>((resolve, reject) => {
    compiler.run((error, stats) => (error != null ? reject(error) : resolve(stats!)));
  });
  const { errors = [], warnings = [] } = stats.toJson();

  if (errors.length > 0) {
    throw new Error(errors.map(({ message }) => message).join('\n'));
  }

  return { file: path.join(directory, 'out.mjs'), warnings: warnings.map(({ message }) => message) };
}

export async function buildWithRsbuild(input: BuildInput): Promise<BuildOutput> {
  const { createRsbuild } = await import('@rsbuild/core');
  const plugin = await loadPlugin('rsbuild');
  const directory = outputDirectory(input);
  const warnings: string[] = [];
  const rsbuild = await createRsbuild({
    cwd: input.root,
    config: {
      logLevel: 'silent',
      plugins: input.options !== false ? [plugin(input.options)] : [],
      source: { entry: { out: path.join(input.root, input.entry) } },
      output: {
        target: 'node',
        distPath: { root: directory },
        filename: { js: '[name].cjs' },
        module: false,
        minify: false,
        // The default only maps lines, and the tests also check columns.
        sourceMap: { js: 'source-map' },
      },
    },
  });

  rsbuild.onAfterBuild(({ stats }) => {
    warnings.push(...(stats?.toJson({ all: false, warnings: true }).warnings ?? []).map(({ message }) => message));
  });
  await rsbuild.build();

  return { file: path.join(directory, 'out.cjs'), warnings };
}

export async function buildWithBun(input: BuildInput): Promise<BuildOutput> {
  const directory = outputDirectory(input);
  const script = path.join(import.meta.dirname, 'bun-build.mjs');
  const stdout = execFileSync(
    path.join(ROOT, 'node_modules/.bin/bun'),
    [script, JSON.stringify({ ...input, directory })],
    {
      cwd: input.root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }
  );

  return { file: path.join(directory, 'out.mjs'), warnings: JSON.parse(stdout) };
}

export async function buildWithFarm(input: BuildInput): Promise<BuildOutput> {
  const directory = outputDirectory(input);
  const script = path.join(import.meta.dirname, 'farm-build.mjs');
  const stdout = execFileSync(process.execPath, [script, JSON.stringify({ ...input, directory })], {
    cwd: input.root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  return { file: path.join(directory, 'out.mjs'), warnings: JSON.parse(stdout.slice(stdout.lastIndexOf('\n[') + 1)) };
}
