import { hasOwn } from './hasOwn.ts';
import { setProperty } from '../../_internal/setProperty.ts';
import { eq } from '../util/eq.ts';

export const assignValue = (object: any, key: PropertyKey, value: any): void => {
  const objValue = object[key];
  if (!(hasOwn(object, key) && eq(objValue, value)) || (value === undefined && !(key in object))) {
    setProperty(object, key, value);
  }
};
