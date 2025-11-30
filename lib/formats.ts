/**
 * Formats module - defines RFC standards for encoding
 */

import type { Format, Formats } from './types.js';

const percentTwenties = /%20/g;

export const formats: Formats = {
  RFC1738: 'RFC1738',
  RFC3986: 'RFC3986',
  default: 'RFC3986' as Format,
  formatters: {
    RFC1738: (value: string): string => {
      return value.replace(percentTwenties, '+');
    },
    RFC3986: (value: string): string => {
      return String(value);
    },
  },
};