/**
 * qs-esm - A modern ESM implementation of the qs library
 *
 * A querystring parsing and stringifying library with some added security.
 */

import { parse } from './parse.js';
import { stringifyFn as stringify } from './stringify.js';
import { formats } from './formats.js';

export { parse, stringify, formats };

export type {
  ParseOptions,
  StringifyOptions,
  Charset,
  ArrayFormat,
  Format,
  Duplicates,
  ParsedQuery,
  Formats,
} from './types.js';

// Default export
export default {
  parse,
  stringify,
  formats,
};