/**
 * Stringify module - converts objects to query strings
 */

import { formats } from './formats.js';
import * as utils from './utils.js';
import type { ArrayFormat, Charset, Format, StringifyOptions } from './types.js';

const has = Object.prototype.hasOwnProperty;
const isArray = Array.isArray;
const push = Array.prototype.push;

const pushToArray = (arr: unknown[], valueOrArray: unknown): void => {
  push.apply(arr, isArray(valueOrArray) ? valueOrArray : [valueOrArray]);
};

const toISO = Date.prototype.toISOString;

const defaultFormat = formats.default;
const defaults: Required<StringifyOptions> = {
  addQueryPrefix: false,
  allowDots: false,
  allowEmptyArrays: false,
  arrayFormat: 'indices',
  charset: 'utf-8',
  charsetSentinel: false,
  commaRoundTrip: false,
  delimiter: '&',
  encode: true,
  encodeDotInKeys: false,
  encoder: utils.encode,
  encodeValuesOnly: false,
  filter: undefined as unknown as ((prefix: string, value: unknown) => unknown),
  format: defaultFormat,
  formatter: formats.formatters[defaultFormat],
  indices: false,
  serializeDate: (date: Date): string => {
    return toISO.call(date);
  },
  skipNulls: false,
  sort: undefined as unknown as (a: string, b: string) => number,
  strictNullHandling: false,
};

const isNonNullishPrimitive = (v: unknown): boolean => {
  return (
    typeof v === 'string' ||
    typeof v === 'number' ||
    typeof v === 'boolean' ||
    typeof v === 'symbol' ||
    typeof v === 'bigint'
  );
};

type ArrayPrefixGenerator = ((prefix: string, key?: string) => string) | 'comma';

const arrayPrefixGenerators: Record<ArrayFormat, ArrayPrefixGenerator> = {
  brackets: (prefix: string): string => {
    return prefix + '[]';
  },
  comma: 'comma',
  indices: (prefix: string, key?: string): string => {
    return prefix + '[' + key + ']';
  },
  repeat: (prefix: string): string => {
    return prefix;
  },
};

// Side channel implementation using WeakMap for cycle detection
const sentinel = Symbol('sentinel');

class SideChannel {
  private channel = new WeakMap<object, unknown>();

  set(key: object | symbol, value: unknown): void {
    this.channel.set(key as object, value);
  }

  get(key: object | symbol): unknown {
    return this.channel.get(key as object);
  }

  has(key: object | symbol): boolean {
    return this.channel.has(key as object);
  }
}

const stringify = (
  object: unknown,
  prefix: string,
  generateArrayPrefix: ArrayPrefixGenerator,
  commaRoundTrip: boolean,
  allowEmptyArrays: boolean,
  strictNullHandling: boolean,
  skipNulls: boolean,
  encodeDotInKeys: boolean,
  encoder: typeof utils.encode | null,
  filter: ((prefix: string, value: unknown) => unknown) | (string | number)[] | undefined,
  sort: ((a: string, b: string) => number) | null,
  allowDots: boolean,
  serializeDate: (date: Date) => string,
  format: Format,
  formatter: (value: string) => string,
  encodeValuesOnly: boolean,
  charset: Charset,
  sideChannel: SideChannel
): string[] => {
  let obj = object;

  // Cycle detection
  let tmpSc: unknown = sideChannel;
  let step = 0;
  let findFlag = false;

  while ((tmpSc = (tmpSc as SideChannel).get(sentinel)) !== undefined && !findFlag) {
    const pos = (tmpSc as SideChannel).get(object as object);
    step += 1;
    if (typeof pos !== 'undefined') {
      if (pos === step) {
        throw new RangeError('Cyclic object value');
      } else {
        findFlag = true;
      }
    }
  }

  if (typeof filter === 'function') {
    obj = filter(prefix, obj);
  } else if (obj instanceof Date) {
    obj = serializeDate(obj);
  } else if (generateArrayPrefix === 'comma' && isArray(obj)) {
    obj = utils.maybeMap(obj as unknown[], (value: unknown) => {
      if (value instanceof Date) {
        return serializeDate(value);
      }
      return value;
    });
  }

  if (obj === null) {
    if (strictNullHandling) {
      return encoder && !encodeValuesOnly
        ? [encoder(prefix, defaults.encoder, charset, 'key', format)]
        : [prefix];
    }
    obj = '';
  }

  if (isNonNullishPrimitive(obj) || utils.isBuffer(obj)) {
    if (encoder) {
      const keyValue = encodeValuesOnly
        ? prefix
        : encoder(prefix, defaults.encoder, charset, 'key', format);
      return [
        formatter(keyValue) +
          '=' +
          formatter(encoder(obj as any, defaults.encoder, charset, 'value', format)),
      ];
    }
    return [formatter(prefix) + '=' + formatter(String(obj))];
  }

  const values: string[] = [];

  if (typeof obj === 'undefined') {
    return values;
  }

  let objKeys: (string | { value: unknown })[];
  if (generateArrayPrefix === 'comma' && isArray(obj)) {
    if (encodeValuesOnly && encoder) {
      obj = utils.maybeMap(obj as unknown[], encoder as (item: unknown) => unknown);
    }
    objKeys = [
      {
        value: (obj as unknown[]).length > 0 ? (obj as unknown[]).join(',') || null : undefined,
      },
    ];
  } else if (isArray(filter)) {
    objKeys = (filter as (string | number)[]).map(k => String(k));
  } else {
    const keys = Object.keys(obj as Record<string, unknown>);
    objKeys = sort ? keys.sort(sort) : keys;
  }

  const encodedPrefix = encodeDotInKeys ? String(prefix).replace(/\./g, '%2E') : String(prefix);

  const adjustedPrefix =
    commaRoundTrip && isArray(obj) && (obj as unknown[]).length === 1
      ? encodedPrefix + '[]'
      : encodedPrefix;

  if (allowEmptyArrays && isArray(obj) && (obj as unknown[]).length === 0) {
    return [adjustedPrefix + '[]'];
  }

  for (let j = 0; j < objKeys.length; ++j) {
    const key = objKeys[j];
    const value =
      typeof key === 'object' && key && typeof (key as { value: unknown }).value !== 'undefined'
        ? (key as { value: unknown }).value
        : (obj as Record<string, unknown>)[key as string];

    if (skipNulls && value === null) {
      continue;
    }

    const encodedKey =
      allowDots && encodeDotInKeys ? String(key).replace(/\./g, '%2E') : String(key);
    const keyPrefix = isArray(obj)
      ? typeof generateArrayPrefix === 'function'
        ? generateArrayPrefix(adjustedPrefix, encodedKey)
        : adjustedPrefix
      : adjustedPrefix + (allowDots ? '.' + encodedKey : '[' + encodedKey + ']');

    if (typeof object === 'object' && object !== null) {
      sideChannel.set(object as object, step);
    }

    const valueSideChannel = new SideChannel();
    valueSideChannel.set(sentinel, sideChannel);

    pushToArray(
      values,
      stringify(
        value,
        keyPrefix,
        generateArrayPrefix,
        commaRoundTrip,
        allowEmptyArrays,
        strictNullHandling,
        skipNulls,
        encodeDotInKeys,
        generateArrayPrefix === 'comma' && encodeValuesOnly && isArray(obj) ? null : encoder,
        filter,
        sort,
        allowDots,
        serializeDate,
        format,
        formatter,
        encodeValuesOnly,
        charset,
        valueSideChannel
      )
    );
  }

  return values;
};

const normalizeStringifyOptions = (opts?: StringifyOptions): Required<StringifyOptions> => {
  if (!opts) {
    return defaults;
  }

  if (
    typeof opts.allowEmptyArrays !== 'undefined' &&
    typeof opts.allowEmptyArrays !== 'boolean'
  ) {
    throw new TypeError(
      '`allowEmptyArrays` option can only be `true` or `false`, when provided'
    );
  }

  if (typeof opts.encodeDotInKeys !== 'undefined' && typeof opts.encodeDotInKeys !== 'boolean') {
    throw new TypeError('`encodeDotInKeys` option can only be `true` or `false`, when provided');
  }

  if (
    opts.encoder !== null &&
    typeof opts.encoder !== 'undefined' &&
    typeof opts.encoder !== 'function'
  ) {
    throw new TypeError('Encoder has to be a function.');
  }

  const charset = opts.charset || defaults.charset;
  if (
    typeof opts.charset !== 'undefined' &&
    opts.charset !== 'utf-8' &&
    opts.charset !== 'iso-8859-1'
  ) {
    throw new TypeError('The charset option must be either utf-8, iso-8859-1, or undefined');
  }

  let format = formats.default;
  if (typeof opts.format !== 'undefined') {
    if (!has.call(formats.formatters, opts.format)) {
      throw new TypeError('Unknown format option provided.');
    }
    format = opts.format;
  }
  const formatter = formats.formatters[format];

  let filter = defaults.filter;
  if (typeof opts.filter === 'function' || isArray(opts.filter)) {
    filter = opts.filter as typeof defaults.filter;
  }

  let arrayFormat: ArrayFormat;
  if (opts.arrayFormat && opts.arrayFormat in arrayPrefixGenerators) {
    arrayFormat = opts.arrayFormat;
  } else if ('indices' in opts) {
    arrayFormat = opts.indices ? 'indices' : 'repeat';
  } else {
    arrayFormat = defaults.arrayFormat;
  }

  if ('commaRoundTrip' in opts && typeof opts.commaRoundTrip !== 'boolean') {
    throw new TypeError('`commaRoundTrip` must be a boolean, or absent');
  }

  const allowDots =
    typeof opts.allowDots === 'undefined'
      ? opts.encodeDotInKeys === true
        ? true
        : defaults.allowDots
      : !!opts.allowDots;

  return {
    addQueryPrefix:
      typeof opts.addQueryPrefix === 'boolean' ? opts.addQueryPrefix : defaults.addQueryPrefix,
    allowDots,
    allowEmptyArrays:
      typeof opts.allowEmptyArrays === 'boolean' ? !!opts.allowEmptyArrays : defaults.allowEmptyArrays,
    arrayFormat,
    charset,
    charsetSentinel:
      typeof opts.charsetSentinel === 'boolean' ? opts.charsetSentinel : defaults.charsetSentinel,
    commaRoundTrip: !!opts.commaRoundTrip,
    delimiter: typeof opts.delimiter === 'undefined' ? defaults.delimiter : opts.delimiter,
    encode: typeof opts.encode === 'boolean' ? opts.encode : defaults.encode,
    encodeDotInKeys:
      typeof opts.encodeDotInKeys === 'boolean' ? opts.encodeDotInKeys : defaults.encodeDotInKeys,
    encoder: typeof opts.encoder === 'function' ? opts.encoder : defaults.encoder,
    encodeValuesOnly:
      typeof opts.encodeValuesOnly === 'boolean' ? opts.encodeValuesOnly : defaults.encodeValuesOnly,
    filter,
    format,
    formatter,
    indices: typeof opts.indices === 'boolean' ? opts.indices : defaults.indices,
    serializeDate:
      typeof opts.serializeDate === 'function' ? opts.serializeDate : defaults.serializeDate,
    skipNulls: typeof opts.skipNulls === 'boolean' ? opts.skipNulls : defaults.skipNulls,
    sort: typeof opts.sort === 'function' ? opts.sort : undefined as unknown as (a: string, b: string) => number,
    strictNullHandling:
      typeof opts.strictNullHandling === 'boolean'
        ? opts.strictNullHandling
        : defaults.strictNullHandling,
  };
};

export const stringifyFn = (object: unknown, opts?: StringifyOptions): string => {
  let obj = object;
  const options = normalizeStringifyOptions(opts);

  let objKeys: string[];
  let filter: typeof options.filter;

  if (typeof options.filter === 'function') {
    filter = options.filter;
    obj = filter('', obj);
  } else if (isArray(options.filter)) {
    filter = options.filter;
    objKeys = filter as unknown as string[];
  }

  const keys: string[] = [];

  if (typeof obj !== 'object' || obj === null) {
    return '';
  }

  const generateArrayPrefix = arrayPrefixGenerators[options.arrayFormat];
  const commaRoundTrip = generateArrayPrefix === 'comma' && options.commaRoundTrip;

  if (!objKeys!) {
    objKeys = Object.keys(obj as Record<string, unknown>);
  }

  if (options.sort) {
    objKeys.sort(options.sort);
  }

  const sideChannel = new SideChannel();
  for (let i = 0; i < objKeys.length; ++i) {
    const key = objKeys[i];
    const value = (obj as Record<string, unknown>)[key];

    if (options.skipNulls && value === null) {
      continue;
    }
    pushToArray(
      keys,
      stringify(
        value,
        key,
        generateArrayPrefix,
        commaRoundTrip,
        options.allowEmptyArrays,
        options.strictNullHandling,
        options.skipNulls,
        options.encodeDotInKeys,
        options.encode ? options.encoder : null,
        options.filter,
        options.sort,
        options.allowDots,
        options.serializeDate,
        options.format,
        options.formatter,
        options.encodeValuesOnly,
        options.charset,
        sideChannel
      )
    );
  }

  const joined = keys.join(options.delimiter);
  let prefix = options.addQueryPrefix === true ? '?' : '';

  if (options.charsetSentinel) {
    if (options.charset === 'iso-8859-1') {
      // encodeURIComponent('&#10003;'), the "numeric entity" representation of a checkmark
      prefix += 'utf8=%26%2310003%3B&';
    } else {
      // encodeURIComponent('✓')
      prefix += 'utf8=%E2%9C%93&';
    }
  }

  return joined.length > 0 ? prefix + joined : '';
};