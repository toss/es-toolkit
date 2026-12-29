import { type DebouncedFunction, throttle, ThrottledFunction } from 'es-toolkit';
import { range } from 'es-toolkit/math';

export const typed: [ThrottledFunction<() => void>, number[], DebouncedFunction<() => void> | null] = [
  throttle(() => {}, 1),
  range(3),
  null,
];
