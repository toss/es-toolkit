import cjsDep from 'fake-cjs-dep';
import { esmDep } from 'fake-esm-dep';
import { defaultImport } from './default-import.js';
import { esToolkit } from './es-toolkit.js';
import { namedImports } from './named-imports.js';
import { placeholder } from './placeholder.js';
import { isEmpty, last } from './re-export.js';
import required from './require.cjs';

const result = {
  defaultImport: defaultImport(),
  esToolkit: esToolkit(),
  namedImports: namedImports(),
  placeholder: placeholder(),
  reExport: [last([1, 2, 3]), isEmpty({})],
  required: required(),
  cjsDep: cjsDep(),
  esmDep: esmDep(),
};

console.log(JSON.stringify(result));
