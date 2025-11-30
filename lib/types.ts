/**
 * Type definitions for qs-esm
 */

export type Charset = 'utf-8' | 'iso-8859-1';

export type ArrayFormat = 'indices' | 'brackets' | 'repeat' | 'comma';

export type Format = 'RFC1738' | 'RFC3986';

export type Duplicates = 'combine' | 'first' | 'last';

export interface ParseOptions {
  /**
   * Set to true to allow dot notation in the parsed output
   * @default false
   */
  allowDots?: boolean;

  /**
   * Set to true to allow empty arrays in the parsed output
   * @default false
   */
  allowEmptyArrays?: boolean;

  /**
   * Set to true to allow properties on the object prototype to be overwritten
   * @default false
   */
  allowPrototypes?: boolean;

  /**
   * Set to true to allow sparse arrays in the parsed output
   * @default false
   */
  allowSparse?: boolean;

  /**
   * The maximum index to use when parsing arrays
   * @default 20
   */
  arrayLimit?: number;

  /**
   * The character set to use when decoding
   * @default 'utf-8'
   */
  charset?: Charset;

  /**
   * Set to true to automatically detect charset from utf8 sentinel
   * @default false
   */
  charsetSentinel?: boolean;

  /**
   * Set to true to parse comma-separated values into arrays
   * @default false
   */
  comma?: boolean;

  /**
   * Set to true to decode dots in keys
   * @default false
   */
  decodeDotInKeys?: boolean;

  /**
   * Custom decoder function
   */
  decoder?: (
    str: string,
    defaultDecoder: unknown,
    charset?: Charset,
    type?: 'key' | 'value'
  ) => string | null;

  /**
   * The delimiter to use when splitting the query string
   * @default '&'
   */
  delimiter?: string | RegExp;

  /**
   * The depth to parse nested objects
   * @default 5
   */
  depth?: number | false;

  /**
   * How to handle duplicate keys
   * @default 'combine'
   */
  duplicates?: Duplicates;

  /**
   * Set to true to ignore the leading ? in the query string
   * @default false
   */
  ignoreQueryPrefix?: boolean;

  /**
   * Set to true to interpret numeric entities in iso-8859-1
   * @default false
   */
  interpretNumericEntities?: boolean;

  /**
   * The maximum number of parameters to parse
   * @default 1000
   */
  parameterLimit?: number;

  /**
   * Set to false to disable array parsing
   * @default true
   */
  parseArrays?: boolean;

  /**
   * Set to true to use plain objects without prototype
   * @default false
   */
  plainObjects?: boolean;

  /**
   * Set to true to throw an error when depth is exceeded
   * @default false
   */
  strictDepth?: boolean;

  /**
   * Set to true to distinguish between null and empty string
   * @default false
   */
  strictNullHandling?: boolean;

  /**
   * Set to true to throw an error when limits are exceeded
   * @default false
   */
  throwOnLimitExceeded?: boolean;
}

export interface StringifyOptions {
  /**
   * Set to true to add a leading ? to the output
   * @default false
   */
  addQueryPrefix?: boolean;

  /**
   * Set to true to use dot notation in the output
   * @default false
   */
  allowDots?: boolean;

  /**
   * Set to true to allow empty arrays in the output
   * @default false
   */
  allowEmptyArrays?: boolean;

  /**
   * The format to use for arrays
   * @default 'indices'
   */
  arrayFormat?: ArrayFormat;

  /**
   * The character set to use when encoding
   * @default 'utf-8'
   */
  charset?: Charset;

  /**
   * Set to true to add charset sentinel to output
   * @default false
   */
  charsetSentinel?: boolean;

  /**
   * Set to true to add [] to single-item arrays when using comma format
   * @default false
   */
  commaRoundTrip?: boolean;

  /**
   * The delimiter to use when joining parameters
   * @default '&'
   */
  delimiter?: string;

  /**
   * Set to false to disable encoding
   * @default true
   */
  encode?: boolean;

  /**
   * Set to true to encode dots in keys
   * @default false
   */
  encodeDotInKeys?: boolean;

  /**
   * Custom encoder function
   */
  encoder?: (
    str: string | number | boolean | symbol | bigint,
    defaultEncoder: unknown,
    charset?: Charset,
    kind?: string,
    format?: Format
  ) => string;

  /**
   * Set to true to only encode values, not keys
   * @default false
   */
  encodeValuesOnly?: boolean;

  /**
   * The output format
   * @default 'RFC3986'
   */
  format?: Format;

  /**
   * Format formatter function
   */
  formatter?: (value: string) => string;

  /**
   * Filter function or array of keys to include
   */
  filter?: ((prefix: string, value: unknown) => unknown) | (string | number)[];

  /**
   * @deprecated Use arrayFormat instead
   */
  indices?: boolean;

  /**
   * Custom date serialization function
   */
  serializeDate?: (date: Date) => string;

  /**
   * Set to true to skip null values
   * @default false
   */
  skipNulls?: boolean;

  /**
   * Sort function for keys
   */
  sort?: (a: string, b: string) => number;

  /**
   * Set to true to distinguish between null and empty string
   * @default false
   */
  strictNullHandling?: boolean;
}

export interface Formats {
  RFC1738: 'RFC1738';
  RFC3986: 'RFC3986';
  default: Format;
  formatters: Record<Format, (value: string) => string>;
}

export type ParsedQuery = Record<string, unknown>;