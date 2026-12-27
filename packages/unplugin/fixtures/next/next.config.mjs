import path from 'node:path';
import { withEsToolkit } from '@es-toolkit/unplugin/next';

const { FIXTURE_DIST_DIR, FIXTURE_OPTIONS, FIXTURE_EXCLUDE, FIXTURE_USER_RULE } = process.env;

const config = {
  // The copy of the fixture uses the dependencies two directories above.
  turbopack: {
    root: path.resolve('../..'),
    ...(FIXTURE_USER_RULE && {
      rules: {
        '*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}': {
          loaders: [path.resolve('user-loader.cjs')],
          condition: { path: /page\.js$/ },
        },
      },
    }),
  },
  typescript: { ignoreBuildErrors: true },
  distDir: FIXTURE_DIST_DIR,
};

export default FIXTURE_OPTIONS
  ? withEsToolkit(config, {
      ...JSON.parse(FIXTURE_OPTIONS),
      ...(FIXTURE_EXCLUDE && {
        transform: { replaceLodash: { exclude: { files: [new RegExp(FIXTURE_EXCLUDE)] } } },
      }),
    })
  : config;
