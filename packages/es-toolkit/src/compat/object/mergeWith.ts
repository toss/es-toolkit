import { cloneDeep } from './cloneDeep.ts';
import { isUnsafeProperty } from '../../_internal/isUnsafeProperty.ts';
import { isBuffer } from '../../predicate/isBuffer.ts';
import { isPrimitive } from '../../predicate/isPrimitive.ts';
import { baseClone } from '../_internal/baseClone.ts';
import { getSymbols } from '../_internal/getSymbols.ts';
import { noop } from '../function/noop.ts';
import { isArguments } from '../predicate/isArguments.ts';
import { isArrayLikeObject } from '../predicate/isArrayLikeObject.ts';
import { isObjectLike } from '../predicate/isObjectLike.ts';
import { isPlainObject } from '../predicate/isPlainObject.ts';
import { isTypedArray } from '../predicate/isTypedArray.ts';

type MergeWithCustomizer = (objValue: any, srcValue: any, key: string, object: any, source: any, stack: any) => any;

/**
 * Merges the properties of a source object into the target object using a customizer function.
 *
 * @template TObject
 * @template TSource
 * @param object - The target object into which the source object properties will be merged.
 * @param source - The source object whose properties will be merged into the target object.
 * @param customizer - The function to customize assigned values.
 * @returns Returns the updated target object with properties from the source object merged in.
 *
 * @example
 * const target = { a: 1, b: 2 };
 * const source = { b: 3, c: 4 };
 *
 * const result = mergeWith(target, source, (objValue, srcValue) => {
 *   if (typeof objValue === 'number' && typeof srcValue === 'number') {
 *     return objValue + srcValue;
 *   }
 * });
 * // => { a: 1, b: 5, c: 4 }
 */
export function mergeWith<TObject, TSource>(
  object: TObject,
  source: TSource,
  customizer: MergeWithCustomizer
): TObject & TSource;

/**
 * Merges the properties of two source objects into the target object using a customizer function.
 *
 * @template TObject
 * @template TSource1
 * @template TSource2
 * @param object - The target object into which the source objects properties will be merged.
 * @param source1 - The first source object.
 * @param source2 - The second source object.
 * @param customizer - The function to customize assigned values.
 * @returns Returns the updated target object with properties from the source objects merged in.
 *
 * @example
 * const target = { a: 1 };
 * const source1 = { b: 2 };
 * const source2 = { c: 3 };
 *
 * const result = mergeWith(target, source1, source2, (objValue, srcValue) => {
 *   if (typeof objValue === 'number' && typeof srcValue === 'number') {
 *     return objValue + srcValue;
 *   }
 * });
 * // => { a: 1, b: 2, c: 3 }
 */
export function mergeWith<TObject, TSource1, TSource2>(
  object: TObject,
  source1: TSource1,
  source2: TSource2,
  customizer: MergeWithCustomizer
): TObject & TSource1 & TSource2;

/**
 * Merges the properties of three source objects into the target object using a customizer function.
 *
 * @template TObject
 * @template TSource1
 * @template TSource2
 * @template TSource3
 * @param object - The target object into which the source objects properties will be merged.
 * @param source1 - The first source object.
 * @param source2 - The second source object.
 * @param source3 - The third source object.
 * @param customizer - The function to customize assigned values.
 * @returns Returns the updated target object with properties from the source objects merged in.
 *
 * @example
 * const target = { a: 1 };
 * const source1 = { b: 2 };
 * const source2 = { c: 3 };
 * const source3 = { d: 4 };
 *
 * const result = mergeWith(target, source1, source2, source3, (objValue, srcValue) => {
 *   if (typeof objValue === 'number' && typeof srcValue === 'number') {
 *     return objValue + srcValue;
 *   }
 * });
 * // => { a: 1, b: 2, c: 3, d: 4 }
 */
export function mergeWith<TObject, TSource1, TSource2, TSource3>(
  object: TObject,
  source1: TSource1,
  source2: TSource2,
  source3: TSource3,
  customizer: MergeWithCustomizer
): TObject & TSource1 & TSource2 & TSource3;

/**
 * Merges the properties of four source objects into the target object using a customizer function.
 *
 * @template TObject
 * @template TSource1
 * @template TSource2
 * @template TSource3
 * @template TSource4
 * @param object - The target object into which the source objects properties will be merged.
 * @param source1 - The first source object.
 * @param source2 - The second source object.
 * @param source3 - The third source object.
 * @param source4 - The fourth source object.
 * @param customizer - The function to customize assigned values.
 * @returns Returns the updated target object with properties from the source objects merged in.
 *
 * @example
 * const target = { a: 1 };
 * const source1 = { b: 2 };
 * const source2 = { c: 3 };
 * const source3 = { d: 4 };
 * const source4 = { e: 5 };
 *
 * const result = mergeWith(target, source1, source2, source3, source4, (objValue, srcValue) => {
 *   if (typeof objValue === 'number' && typeof srcValue === 'number') {
 *     return objValue + srcValue;
 *   }
 * });
 * // => { a: 1, b: 2, c: 3, d: 4, e: 5 }
 */
export function mergeWith<TObject, TSource1, TSource2, TSource3, TSource4>(
  object: TObject,
  source1: TSource1,
  source2: TSource2,
  source3: TSource3,
  source4: TSource4,
  customizer: MergeWithCustomizer
): TObject & TSource1 & TSource2 & TSource3 & TSource4;

/**
 * Merges the properties of one or more source objects into the target object.
 *
 * @param object - The target object into which the source object properties will be merged.
 * @param otherArgs - Additional source objects to merge into the target object, optionally followed by the custom `merge` function.
 * @returns The updated target object with properties from the source object(s) merged in.
 *
 * @example
 * const target = { a: 1, b: 2 };
 * const source = { b: 3, c: 4 };
 *
 * const result = mergeWith(target, source, (objValue, srcValue) => {
 *   if (typeof objValue === 'number' && typeof srcValue === 'number') {
 *     return objValue + srcValue;
 *   }
 * });
 * // => { a: 1, b: 5, c: 4 }
 *
 * @example
 * // The last argument is only treated as the customizer when it is callable.
 * const result = mergeWith({ a: 1 }, { b: 2 }, { c: 3 });
 * // => { a: 1, b: 2, c: 3 }
 */
export function mergeWith(object: any, ...otherArgs: any[]): any;

/**
 * Merges the properties of one or more source objects into the target object using a customizer function.
 *
 * This function performs a deep merge, recursively merging nested objects and arrays.
 * If a property in the source object is an array or object and the corresponding property in the target object is also an array or object, they will be merged.
 * If a property in the source object is `undefined`, it will not overwrite a defined property in the target object.
 *
 * You can provide a custom `merge` function to control how properties are merged. The `merge` function is called for each property that is being merged and receives the following arguments:
 *
 * - `targetValue`: The current value of the property in the target object.
 * - `sourceValue`: The value of the property in the source object.
 * - `key`: The key of the property being merged.
 * - `target`: The target object.
 * - `source`: The source object.
 * - `stack`: A `Map` used to keep track of objects that have already been processed to handle circular references.
 *
 * The `merge` function should return the value to be set in the target object. If it returns `undefined`, a default deep merge will be applied for arrays and objects.
 *
 * The `merge` function is optional. It is only treated as a customizer when the last argument is callable;
 * otherwise the last argument is merged as another source and the default deep merge is applied.
 *
 * The function can handle multiple source objects and will merge them all into the target object.
 *
 * @param object - The target object into which the source object properties will be merged. This object is modified in place.
 * @param otherArgs - Additional source objects to merge into the target object, optionally followed by the custom `merge` function.
 * @returns The updated target object with properties from the source object(s) merged in.
 *
 * @example
 * const target = { a: 1, b: 2 };
 * const source = { b: 3, c: 4 };
 *
 * mergeWith(target, source, (targetValue, sourceValue) => {
 *   if (typeof targetValue === 'number' && typeof sourceValue === 'number') {
 *     return targetValue + sourceValue;
 *   }
 * });
 * // Returns { a: 1, b: 5, c: 4 }
 * @example
 * const target = { a: [1], b: [2] };
 * const source = { a: [3], b: [4] };
 *
 * const result = mergeWith(target, source, (objValue, srcValue) => {
 *   if (Array.isArray(objValue)) {
 *     return objValue.concat(srcValue);
 *   }
 * });
 * // => { a: [1, 3], b: [2, 4] }
 *
 * @example
 * // Without a customizer, every argument after the target is merged as a source.
 * const result = mergeWith({ a: 1 }, { b: 2 }, { c: 3 });
 * // Returns { a: 1, b: 2, c: 3 }
 */
export function mergeWith(object: any, ...otherArgs: any[]): any {
  const last = otherArgs[otherArgs.length - 1];
  const hasCustomizer = typeof last === 'function';
  const sources = hasCustomizer ? otherArgs.slice(0, -1) : otherArgs;
  const merge = (hasCustomizer ? last : noop) as (
    targetValue: any,
    sourceValue: any,
    key: string | symbol,
    target: any,
    source: any,
    stack: Map<any, any>
  ) => any;

  let result = object;

  for (let i = 0; i < sources.length; i++) {
    const source = sources[i];

    result = mergeWithDeep(result, source, merge, new Map());
  }

  return result;
}

function mergeWithDeep(
  target: any,
  source: any,
  merge: (
    targetValue: any,
    sourceValue: any,
    key: string | symbol,
    target: any,
    source: any,
    stack: Map<any, any>
  ) => any,
  stack: Map<any, any>
) {
  if (isPrimitive(target)) {
    target = Object(target);
  }

  if (source == null || typeof source !== 'object') {
    return target;
  }

  if (stack.has(source)) {
    return baseClone(stack.get(source));
  }

  stack.set(source, target);

  if (Array.isArray(source)) {
    source = source.slice();
    for (let i = 0; i < source.length; i++) {
      if (!(i in source)) {
        source[i] = undefined;
      }
    }
  }

  const sourceKeys = [...Object.keys(source), ...getSymbols(source)];

  for (let i = 0; i < sourceKeys.length; i++) {
    const key = sourceKeys[i];

    if (isUnsafeProperty(key)) {
      continue;
    }

    let sourceValue = source[key];
    let targetValue = target[key];

    if (isArguments(sourceValue)) {
      sourceValue = Object.assign({}, sourceValue);
    }

    if (isArguments(targetValue)) {
      targetValue = Object.assign({}, targetValue);
    }

    if (isBuffer(sourceValue)) {
      sourceValue = cloneDeep(sourceValue);
    }

    if (Array.isArray(sourceValue)) {
      if (Array.isArray(targetValue)) {
        const cloned: any = [];
        // for custom properties on arrays
        const targetKeys = Reflect.ownKeys(targetValue);

        for (let i = 0; i < targetKeys.length; i++) {
          const targetKey = targetKeys[i] as keyof typeof targetValue;
          cloned[targetKey] = targetValue[targetKey];
        }

        targetValue = cloned;
      } else if (isArrayLikeObject(targetValue)) {
        // array-like object: only copy numeric indices
        const cloned: any = [];

        for (let i = 0; i < targetValue.length; i++) {
          cloned[i] = targetValue[i];
        }

        targetValue = cloned;
      } else {
        targetValue = [];
      }
    }

    const merged = merge(targetValue, sourceValue, key, target, source, stack);
    const isNonObjectTarget = targetValue == null || typeof targetValue !== 'object';

    if (merged !== undefined) {
      target[key] = merged;
    } else if (Array.isArray(sourceValue)) {
      target[key] = mergeWithDeep(targetValue, sourceValue, merge, stack);
    } else if (
      isObjectLike(targetValue) &&
      isObjectLike(sourceValue) &&
      (isPlainObject(targetValue) ||
        isPlainObject(sourceValue) ||
        isTypedArray(targetValue) ||
        isTypedArray(sourceValue))
    ) {
      target[key] = mergeWithDeep(targetValue, sourceValue, merge, stack);
    } else if (isNonObjectTarget && isPlainObject(sourceValue)) {
      target[key] = mergeWithDeep({}, sourceValue, merge, stack);
    } else if (isNonObjectTarget && isTypedArray(sourceValue)) {
      target[key] = cloneDeep(sourceValue);
    } else if (targetValue === undefined || sourceValue !== undefined) {
      target[key] = sourceValue;
    }
  }

  return target;
}
