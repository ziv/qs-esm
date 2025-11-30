/**
 * Utils tests ported from original qs library
 */

import { test, describe } from 'node:test';
import * as assert from 'node:assert';
import * as utils from '../lib/utils.js';

describe('utils', () => {
  describe('merge()', () => {
    test('merges true into null', () => {
      assert.deepStrictEqual(utils.merge(null, true), [null, true]);
    });

    test('merges null into an array', () => {
      assert.deepStrictEqual(utils.merge(null, [42]), [null, 42]);
    });

    test('merges two objects with the same key', () => {
      assert.deepStrictEqual(utils.merge({ a: 'b' }, { a: 'c' }), { a: ['b', 'c'] });
    });

    test('merges a standalone and an object into an array', () => {
      const oneMerged = utils.merge({ foo: 'bar' }, { foo: { first: '123' } });
      assert.deepStrictEqual(oneMerged, { foo: ['bar', { first: '123' }] });
    });

    test('merges a standalone and two objects into an array', () => {
      const twoMerged = utils.merge({ foo: ['bar', { first: '123' }] }, { foo: { second: '456' } });
      assert.deepStrictEqual(twoMerged, { foo: { 0: 'bar', 1: { first: '123' }, second: '456' } });
    });

    test('merges an object sandwiched by two standalones into an array', () => {
      const sandwiched = utils.merge({ foo: ['bar', { first: '123', second: '456' }] }, { foo: 'baz' });
      assert.deepStrictEqual(sandwiched, { foo: ['bar', { first: '123', second: '456' }, 'baz'] });
    });

    test('merges nested arrays', () => {
      const nestedArrays = utils.merge({ foo: ['baz'] }, { foo: ['bar', 'xyzzy'] });
      assert.deepStrictEqual(nestedArrays, { foo: ['baz', 'bar', 'xyzzy'] });
    });

    test('merges non-object source', () => {
      const noOptionsNonObjectSource = utils.merge({ foo: 'baz' }, 'bar');
      assert.deepStrictEqual(noOptionsNonObjectSource, { foo: 'baz', bar: true });
    });

    test('functions can not be merged into', () => {
      const func = function f() {};
      assert.deepStrictEqual(
        utils.merge(func, { foo: 'bar' }),
        [func, { foo: 'bar' }]
      );
    });

    test('functions can be merge sources', () => {
      const func: any = function f() {};
      func.bar = 'baz';
      assert.deepStrictEqual(
        utils.merge({ foo: 'bar' }, func),
        { foo: 'bar', bar: 'baz' }
      );
    });

    test('avoids invoking array setters unnecessarily', () => {
      let setCount = 0;
      let getCount = 0;
      const observed: any = [];
      Object.defineProperty(observed, 0, {
        get: function () {
          getCount += 1;
          return { bar: 'baz' };
        },
        set: function () { setCount += 1; },
      });
      utils.merge(observed, [null]);
      assert.strictEqual(setCount, 0);
      assert.strictEqual(getCount, 1);
      observed[0] = observed[0]; // eslint-disable-line no-self-assign
      assert.strictEqual(setCount, 1);
      assert.strictEqual(getCount, 2);
    });
  });

  describe('assign()', () => {
    test('assigns source to target', () => {
      const target = { a: 1, b: 2 };
      const source = { b: 3, c: 4 };
      const result = utils.assign(target, source);

      assert.strictEqual(result, target);
      assert.deepStrictEqual(target, { a: 1, b: 3, c: 4 });
      assert.deepStrictEqual(source, { b: 3, c: 4 });
    });
  });

  describe('combine()', () => {
    test('both arrays', () => {
      const a = [1];
      const b = [2];
      const combined = utils.combine(a, b);

      assert.deepStrictEqual(a, [1]);
      assert.deepStrictEqual(b, [2]);
      assert.notStrictEqual(a, combined);
      assert.notStrictEqual(b, combined);
      assert.deepStrictEqual(combined, [1, 2]);
    });

    test('one array, one non-array', () => {
      const aN = 1;
      const a = [aN];
      const bN = 2;
      const b = [bN];

      const combinedAnB = utils.combine(aN, b);
      assert.deepStrictEqual(b, [bN]);
      assert.notStrictEqual(aN, combinedAnB);
      assert.notStrictEqual(a, combinedAnB);
      assert.notStrictEqual(bN, combinedAnB);
      assert.notStrictEqual(b, combinedAnB);
      assert.deepStrictEqual([1, 2], combinedAnB);

      const combinedABn = utils.combine(a, bN);
      assert.deepStrictEqual(a, [aN]);
      assert.notStrictEqual(aN, combinedABn);
      assert.notStrictEqual(a, combinedABn);
      assert.notStrictEqual(bN, combinedABn);
      assert.notStrictEqual(b, combinedABn);
      assert.deepStrictEqual([1, 2], combinedABn);
    });

    test('neither is an array', () => {
      const combined = utils.combine(1, 2);
      assert.notStrictEqual(1, combined);
      assert.notStrictEqual(2, combined);
      assert.deepStrictEqual([1, 2], combined);
    });
  });

  describe('decode()', () => {
    test('decodes + to space', () => {
      assert.strictEqual(utils.decode('a+b'), 'a b');
    });

    test('decodes a string', () => {
      assert.strictEqual(utils.decode('name%2Eobj'), 'name.obj');
    });

    test('decodes a string in iso-8859-1', () => {
      assert.strictEqual(utils.decode('name%2Eobj%2Efoo', null, 'iso-8859-1'), 'name.obj.foo');
    });
  });

  describe('encode()', () => {
    test('throws on null primitives', () => {
      assert.throws(() => utils.encode(null as any), TypeError);
      assert.throws(() => utils.encode(undefined as any), TypeError);
    });

    test('empty string returns itself', () => {
      assert.strictEqual(utils.encode(''), '');
    });

    test('encodes symbols', () => {
      assert.strictEqual(utils.encode(Symbol('x')), 'Symbol%28x%29');
    });

    test('encodes parentheses', () => {
      assert.strictEqual(utils.encode('(abc)'), '%28abc%29');
    });

    test('toStrings and encodes parentheses', () => {
      assert.strictEqual(
        utils.encode({ toString: () => '(abc)' } as any),
        '%28abc%29'
      );
    });

    test('encodes in iso-8859-1', () => {
      assert.strictEqual(
        utils.encode('abc 123 💩', null, 'iso-8859-1'),
        'abc%20123%20%26%2355357%3B%26%2356489%3B'
      );
    });

    test('encodes a long string', () => {
      let longString = '';
      let expectedString = '';
      for (let i = 0; i < 1500; i++) {
        longString += ' ';
        expectedString += '%20';
      }

      assert.strictEqual(utils.encode(longString), expectedString);
    });

    test('encodes parens normally', () => {
      assert.strictEqual(utils.encode('\x28\x29'), '%28%29');
    });

    test('does not encode parens in RFC1738', () => {
      assert.strictEqual(utils.encode('\x28\x29', null, undefined, undefined, 'RFC1738'), '()');
    });

    test('encodes multibyte chars', () => {
      assert.strictEqual(utils.encode('Āက\uF900'), '%C4%80%E1%80%80%EF%A4%80');
    });

    test('encodes lone surrogates', () => {
      assert.strictEqual(utils.encode('\uD83D \uDCA9'), '%F0%9F%90%A0%F0%BA%90%80');
    });
  });

  describe('isBuffer()', () => {
    test('returns false for non-buffers', () => {
      const values = [null, undefined, true, false, '', 'abc', 42, 0, NaN, {}, [], function () {}, /a/g];
      values.forEach(x => {
        assert.strictEqual(utils.isBuffer(x), false);
      });
    });

    test('returns false for fake buffer', () => {
      const fakeBuffer = { constructor: Buffer };
      assert.strictEqual(utils.isBuffer(fakeBuffer), false);
    });

    test('returns true for real Buffer instance', () => {
      const buffer = Buffer.from('abc');
      assert.strictEqual(utils.isBuffer(buffer), true);
    });
  });

  describe('isRegExp()', () => {
    test('returns true for RegExp', () => {
      assert.strictEqual(utils.isRegExp(/a/g), true);
      assert.strictEqual(utils.isRegExp(new RegExp('a', 'g')), true);
    });

    test('returns false for non-RegExp', () => {
      assert.strictEqual(utils.isRegExp(new Date()), false);
      const primitives = [null, undefined, true, false, '', 'abc', 42, 0, NaN];
      primitives.forEach(primitive => {
        assert.strictEqual(utils.isRegExp(primitive), false);
      });
    });
  });

  describe('compact()', () => {
    test('removes undefined from arrays', () => {
      const result = utils.compact({ a: [undefined, 'b', undefined, 'c'] });
      assert.deepStrictEqual(result, { a: ['b', 'c'] });
    });

    test('removes undefined from nested structures', () => {
      const result = utils.compact({ a: { b: [undefined, 'c', undefined] } });
      assert.deepStrictEqual(result, { a: { b: ['c'] } });
    });
  });
});
