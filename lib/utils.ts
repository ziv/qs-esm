/**
 * Utility functions for qs-esm
 */

import { formats } from './formats.js';
import type { Charset, Format, ParseOptions } from './types.js';

const has = Object.prototype.hasOwnProperty;
const isArray = Array.isArray;

// Pre-compute hex table for encoding
const hexTable = (() => {
  const array: string[] = [];
  for (let i = 0; i < 256; ++i) {
    array.push('%' + ((i < 16 ? '0' : '') + i.toString(16)).toUpperCase());
  }
  return array;
})();

interface QueueItem {
  obj: Record<string, unknown>;
  prop: string;
}

const compactQueue = (queue: QueueItem[]): void => {
  while (queue.length > 1) {
    const item = queue.pop()!;
    const obj = item.obj[item.prop];

    if (isArray(obj)) {
      const compacted: unknown[] = [];
      for (let j = 0; j < obj.length; ++j) {
        if (typeof obj[j] !== 'undefined') {
          compacted.push(obj[j]);
        }
      }
      item.obj[item.prop] = compacted;
    }
  }
};

export const arrayToObject = (
  source: unknown[],
  options?: ParseOptions
): Record<string, unknown> => {
  const obj: Record<string, unknown> = options?.plainObjects ? Object.create(null) : {};
  for (let i = 0; i < source.length; ++i) {
    if (typeof source[i] !== 'undefined') {
      obj[i] = source[i];
    }
  }
  return obj;
};

export const merge = (
  target: unknown,
  source: unknown,
  options?: ParseOptions
): unknown => {
  if (!source) {
    return target;
  }

  if (typeof source !== 'object' && typeof source !== 'function') {
    if (isArray(target)) {
      target.push(source);
    } else if (target && typeof target === 'object') {
      if (
        (options && (options.plainObjects || options.allowPrototypes)) ||
        !has.call(Object.prototype, source as string)
      ) {
        (target as Record<string, unknown>)[source as string] = true;
      }
    } else {
      return [target, source];
    }
    return target;
  }

  if (!target || typeof target !== 'object') {
    return [target].concat(source as unknown[]);
  }

  let mergeTarget = target;
  if (isArray(target) && !isArray(source)) {
    mergeTarget = arrayToObject(target, options);
  }

  if (isArray(target) && isArray(source)) {
    source.forEach((item: unknown, i: number) => {
      if (has.call(target, i)) {
        const targetItem = (target as unknown[])[i];
        if (targetItem && typeof targetItem === 'object' && item && typeof item === 'object') {
          (target as unknown[])[i] = merge(targetItem, item, options);
        } else {
          (target as unknown[]).push(item);
        }
      } else {
        (target as unknown[])[i] = item;
      }
    });
    return target;
  }

  return Object.keys(source as Record<string, unknown>).reduce(
    (acc: Record<string, unknown>, key: string) => {
      const value = (source as Record<string, unknown>)[key];
      if (has.call(acc, key)) {
        acc[key] = merge(acc[key], value, options);
      } else {
        acc[key] = value;
      }
      return acc;
    },
    mergeTarget as Record<string, unknown>
  );
};

export const assign = (
  target: Record<string, unknown>,
  source: Record<string, unknown>
): Record<string, unknown> => {
  return Object.keys(source).reduce((acc, key) => {
    acc[key] = source[key];
    return acc;
  }, target);
};

export const decode = (str: string, _defaultDecoder?: unknown, charset?: Charset): string => {
  const strWithoutPlus = str.replace(/\+/g, ' ');
  if (charset === 'iso-8859-1') {
    // unescape never throws, no try...catch needed:
    return strWithoutPlus.replace(/%[0-9a-f]{2}/gi, unescape);
  }
  // utf-8
  try {
    return decodeURIComponent(strWithoutPlus);
  } catch (e) {
    return strWithoutPlus;
  }
};

const limit = 1024;

export const encode = (
  str: string | number | boolean | symbol | bigint,
  _defaultEncoder?: unknown,
  charset?: Charset,
  _kind?: string,
  format?: Format
): string => {
  // This code was originally written by Brian White (mscdex) for the io.js core querystring library.
  // It has been adapted here for stricter adherence to RFC 3986
  if ((str as string).length === 0) {
    return str as string;
  }

  let string = str as string;
  if (typeof str === 'symbol') {
    string = Symbol.prototype.toString.call(str);
  } else if (typeof str !== 'string') {
    string = String(str);
  }

  if (charset === 'iso-8859-1') {
    return escape(string).replace(/%u[0-9a-f]{4}/gi, ($0: string) => {
      return '%26%23' + parseInt($0.slice(2), 16) + '%3B';
    });
  }

  let out = '';
  for (let j = 0; j < string.length; j += limit) {
    const segment = string.length >= limit ? string.slice(j, j + limit) : string;
    const arr: string[] = [];

    for (let i = 0; i < segment.length; ++i) {
      const c = segment.charCodeAt(i);
      if (
        c === 0x2d || // -
        c === 0x2e || // .
        c === 0x5f || // _
        c === 0x7e || // ~
        (c >= 0x30 && c <= 0x39) || // 0-9
        (c >= 0x41 && c <= 0x5a) || // A-Z
        (c >= 0x61 && c <= 0x7a) || // a-z
        (format === formats.RFC1738 && (c === 0x28 || c === 0x29)) // ( )
      ) {
        arr[arr.length] = segment.charAt(i);
        continue;
      }

      if (c < 0x80) {
        arr[arr.length] = hexTable[c];
        continue;
      }

      if (c < 0x800) {
        arr[arr.length] = hexTable[0xc0 | (c >> 6)] + hexTable[0x80 | (c & 0x3f)];
        continue;
      }

      if (c < 0xd800 || c >= 0xe000) {
        arr[arr.length] =
          hexTable[0xe0 | (c >> 12)] +
          hexTable[0x80 | ((c >> 6) & 0x3f)] +
          hexTable[0x80 | (c & 0x3f)];
        continue;
      }

      i += 1;
      const c2 = 0x10000 + (((c & 0x3ff) << 10) | (segment.charCodeAt(i) & 0x3ff));

      arr[arr.length] =
        hexTable[0xf0 | (c2 >> 18)] +
        hexTable[0x80 | ((c2 >> 12) & 0x3f)] +
        hexTable[0x80 | ((c2 >> 6) & 0x3f)] +
        hexTable[0x80 | (c2 & 0x3f)];
    }

    out += arr.join('');
  }

  return out;
};

export const compact = (value: unknown): unknown => {
  const queue: QueueItem[] = [{ obj: { o: value } as Record<string, unknown>, prop: 'o' }];
  const refs: unknown[] = [];

  for (let i = 0; i < queue.length; ++i) {
    const item = queue[i];
    const obj = item.obj[item.prop];

    const keys = Object.keys(obj as Record<string, unknown>);
    for (let j = 0; j < keys.length; ++j) {
      const key = keys[j];
      const val = (obj as Record<string, unknown>)[key];
      if (typeof val === 'object' && val !== null && refs.indexOf(val) === -1) {
        queue.push({ obj: obj as Record<string, unknown>, prop: key });
        refs.push(val);
      }
    }
  }

  compactQueue(queue);

  return value;
};

export const isRegExp = (obj: unknown): obj is RegExp => {
  return Object.prototype.toString.call(obj) === '[object RegExp]';
};

export const isBuffer = (obj: unknown): boolean => {
  if (!obj || typeof obj !== 'object') {
    return false;
  }

  const bufferObj = obj as { constructor?: { isBuffer?: (obj: unknown) => boolean } };
  return !!(
    bufferObj.constructor &&
    bufferObj.constructor.isBuffer &&
    bufferObj.constructor.isBuffer(obj)
  );
};

export const combine = (a: unknown, b: unknown): unknown[] => {
  return ([] as unknown[]).concat(a as unknown[], b as unknown[]);
};

export const maybeMap = <T, R>(val: T | T[], fn: (item: T) => R): R | R[] => {
  if (isArray(val)) {
    const mapped: R[] = [];
    for (let i = 0; i < val.length; i += 1) {
      mapped.push(fn(val[i]));
    }
    return mapped;
  }
  return fn(val);
};