import * as compat from './compat.ts';

type ToolkitFn = (value: any) => any;

type Compat = typeof compat;

export interface Toolkit extends ToolkitFn, Compat {}

// Cast the initial function to the combined Toolkit type
export const toolkit: Toolkit = ((value: any) => {
  return value;
}) as Toolkit;

// Assign properties from compat module
Object.assign(toolkit, compat);

// Use `_` as the placeholder, like lodash
toolkit.bind.placeholder = toolkit;
toolkit.bindKey.placeholder = toolkit;
toolkit.curry.placeholder = toolkit;
toolkit.curryRight.placeholder = toolkit;
toolkit.partial.placeholder = toolkit;
toolkit.partialRight.placeholder = toolkit;
