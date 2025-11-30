/**
 * Parse tests ported from original qs library
 */

import { test, describe } from 'node:test';
import * as assert from 'node:assert';
import { parse } from '../lib';

describe('parse()', () => {
  test('parses a simple string', () => {
    assert.deepStrictEqual(parse('0=foo'), { 0: 'foo' });
    assert.deepStrictEqual(parse('foo=c++'), { foo: 'c  ' });
    assert.deepStrictEqual(parse('a[>=]=23'), { a: { '>=': '23' } });
    assert.deepStrictEqual(parse('a[<=>]==23'), { a: { '<=>': '=23' } });
    assert.deepStrictEqual(parse('a[==]=23'), { a: { '==': '23' } });
    assert.deepStrictEqual(parse('foo', { strictNullHandling: true }), { foo: null });
    assert.deepStrictEqual(parse('foo'), { foo: '' });
    assert.deepStrictEqual(parse('foo='), { foo: '' });
    assert.deepStrictEqual(parse('foo=bar'), { foo: 'bar' });
    assert.deepStrictEqual(parse(' foo = bar = baz '), { ' foo ': ' bar = baz ' });
    assert.deepStrictEqual(parse('foo=bar=baz'), { foo: 'bar=baz' });
    assert.deepStrictEqual(parse('foo=bar&bar=baz'), { foo: 'bar', bar: 'baz' });
    assert.deepStrictEqual(parse('foo2=bar2&baz2='), { foo2: 'bar2', baz2: '' });
    assert.deepStrictEqual(parse('foo=bar&baz', { strictNullHandling: true }), { foo: 'bar', baz: null });
    assert.deepStrictEqual(parse('foo=bar&baz'), { foo: 'bar', baz: '' });
    assert.deepStrictEqual(parse('cht=p3&chd=t:60,40&chs=250x100&chl=Hello|World'), {
      cht: 'p3',
      chd: 't:60,40',
      chs: '250x100',
      chl: 'Hello|World',
    });
  });

  test('comma: false', () => {
    assert.deepStrictEqual(parse('a[]=b&a[]=c'), { a: ['b', 'c'] });
    assert.deepStrictEqual(parse('a[0]=b&a[1]=c'), { a: ['b', 'c'] });
    assert.deepStrictEqual(parse('a=b,c'), { a: 'b,c' });
    assert.deepStrictEqual(parse('a=b&a=c'), { a: ['b', 'c'] });
  });

  test('comma: true', () => {
    assert.deepStrictEqual(parse('a[]=b&a[]=c', { comma: true }), { a: ['b', 'c'] });
    assert.deepStrictEqual(parse('a[0]=b&a[1]=c', { comma: true }), { a: ['b', 'c'] });
    assert.deepStrictEqual(parse('a=b,c', { comma: true }), { a: ['b', 'c'] });
    assert.deepStrictEqual(parse('a=b&a=c', { comma: true }), { a: ['b', 'c'] });
  });

  test('allows enabling dot notation', () => {
    assert.deepStrictEqual(parse('a.b=c'), { 'a.b': 'c' });
    assert.deepStrictEqual(parse('a.b=c', { allowDots: true }), { a: { b: 'c' } });
  });

  test('decode dot keys correctly', () => {
    assert.deepStrictEqual(
      parse('name%252Eobj.first=John&name%252Eobj.last=Doe', { allowDots: false, decodeDotInKeys: false }),
      { 'name%2Eobj.first': 'John', 'name%2Eobj.last': 'Doe' }
    );
    assert.deepStrictEqual(
      parse('name.obj.first=John&name.obj.last=Doe', { allowDots: true, decodeDotInKeys: false }),
      { name: { obj: { first: 'John', last: 'Doe' } } }
    );
    assert.deepStrictEqual(
      parse('name%252Eobj.first=John&name%252Eobj.last=Doe', { allowDots: true, decodeDotInKeys: false }),
      { 'name%2Eobj': { first: 'John', last: 'Doe' } }
    );
    assert.deepStrictEqual(
      parse('name%252Eobj.first=John&name%252Eobj.last=Doe', { allowDots: true, decodeDotInKeys: true }),
      { 'name.obj': { first: 'John', last: 'Doe' } }
    );

    assert.deepStrictEqual(
      parse(
        'name%252Eobj%252Esubobject.first%252Egodly%252Ename=John&name%252Eobj%252Esubobject.last=Doe',
        { allowDots: false, decodeDotInKeys: false }
      ),
      { 'name%2Eobj%2Esubobject.first%2Egodly%2Ename': 'John', 'name%2Eobj%2Esubobject.last': 'Doe' }
    );
    assert.deepStrictEqual(
      parse(
        'name.obj.subobject.first.godly.name=John&name.obj.subobject.last=Doe',
        { allowDots: true, decodeDotInKeys: false }
      ),
      { name: { obj: { subobject: { first: { godly: { name: 'John' } }, last: 'Doe' } } } }
    );
    assert.deepStrictEqual(
      parse(
        'name%252Eobj%252Esubobject.first%252Egodly%252Ename=John&name%252Eobj%252Esubobject.last=Doe',
        { allowDots: true, decodeDotInKeys: true }
      ),
      { 'name.obj.subobject': { 'first.godly.name': 'John', last: 'Doe' } }
    );
    assert.deepStrictEqual(
      parse('name%252Eobj.first=John&name%252Eobj.last=Doe'),
      { 'name%2Eobj.first': 'John', 'name%2Eobj.last': 'Doe' }
    );
  });

  test('decodes dot in key of object, and allow enabling dot notation when decodeDotInKeys is set to true and allowDots is undefined', () => {
    assert.deepStrictEqual(
      parse(
        'name%252Eobj%252Esubobject.first%252Egodly%252Ename=John&name%252Eobj%252Esubobject.last=Doe',
        { decodeDotInKeys: true }
      ),
      { 'name.obj.subobject': { 'first.godly.name': 'John', last: 'Doe' } }
    );
  });

  test('throws when decodeDotInKeys is not of type boolean', () => {
    assert.throws(
      () => { parse('foo[]&bar=baz', { decodeDotInKeys: 'foobar' as any }); },
      TypeError
    );
    assert.throws(
      () => { parse('foo[]&bar=baz', { decodeDotInKeys: 0 as any }); },
      TypeError
    );
    assert.throws(
      () => { parse('foo[]&bar=baz', { decodeDotInKeys: NaN as any }); },
      TypeError
    );
    assert.throws(
      () => { parse('foo[]&bar=baz', { decodeDotInKeys: null as any }); },
      TypeError
    );
  });

  test('allows empty arrays in obj values', () => {
    assert.deepStrictEqual(parse('foo[]&bar=baz', { allowEmptyArrays: true }), { foo: [], bar: 'baz' });
    assert.deepStrictEqual(parse('foo[]&bar=baz', { allowEmptyArrays: false }), { foo: [''], bar: 'baz' });
  });

  test('throws when allowEmptyArrays is not of type boolean', () => {
    assert.throws(
      () => { parse('foo[]&bar=baz', { allowEmptyArrays: 'foobar' as any }); },
      TypeError
    );
    assert.throws(
      () => { parse('foo[]&bar=baz', { allowEmptyArrays: 0 as any }); },
      TypeError
    );
    assert.throws(
      () => { parse('foo[]&bar=baz', { allowEmptyArrays: NaN as any }); },
      TypeError
    );
    assert.throws(
      () => { parse('foo[]&bar=baz', { allowEmptyArrays: null as any }); },
      TypeError
    );
  });

  test('allowEmptyArrays + strictNullHandling', () => {
    assert.deepStrictEqual(
      parse('testEmptyArray[]', { strictNullHandling: true, allowEmptyArrays: true }),
      { testEmptyArray: [] }
    );
  });

  test('parses a single nested string', () => {
    assert.deepStrictEqual(parse('a[b]=c'), { a: { b: 'c' } });
  });

  test('parses a double nested string', () => {
    assert.deepStrictEqual(parse('a[b][c]=d'), { a: { b: { c: 'd' } } });
  });

  test('defaults to a depth of 5', () => {
    assert.deepStrictEqual(
      parse('a[b][c][d][e][f][g][h]=i'),
      { a: { b: { c: { d: { e: { f: { '[g][h]': 'i' } } } } } } }
    );
  });

  test('only parses one level when depth = 1', () => {
    assert.deepStrictEqual(parse('a[b][c]=d', { depth: 1 }), { a: { b: { '[c]': 'd' } } });
    assert.deepStrictEqual(parse('a[b][c][d]=e', { depth: 1 }), { a: { b: { '[c][d]': 'e' } } });
  });

  test('uses original key when depth = 0', () => {
    assert.deepStrictEqual(parse('a[0]=b&a[1]=c', { depth: 0 }), { 'a[0]': 'b', 'a[1]': 'c' });
    assert.deepStrictEqual(
      parse('a[0][0]=b&a[0][1]=c&a[1]=d&e=2', { depth: 0 }),
      { 'a[0][0]': 'b', 'a[0][1]': 'c', 'a[1]': 'd', e: '2' }
    );
  });

  test('uses original key when depth = false', () => {
    assert.deepStrictEqual(parse('a[0]=b&a[1]=c', { depth: false }), { 'a[0]': 'b', 'a[1]': 'c' });
    assert.deepStrictEqual(
      parse('a[0][0]=b&a[0][1]=c&a[1]=d&e=2', { depth: false }),
      { 'a[0][0]': 'b', 'a[0][1]': 'c', 'a[1]': 'd', e: '2' }
    );
  });

  test('parses a simple array', () => {
    assert.deepStrictEqual(parse('a=b&a=c'), { a: ['b', 'c'] });
  });

  test('parses an explicit array', () => {
    assert.deepStrictEqual(parse('a[]=b'), { a: ['b'] });
    assert.deepStrictEqual(parse('a[]=b&a[]=c'), { a: ['b', 'c'] });
    assert.deepStrictEqual(parse('a[]=b&a[]=c&a[]=d'), { a: ['b', 'c', 'd'] });
  });

  test('parses a mix of simple and explicit arrays', () => {
    assert.deepStrictEqual(parse('a=b&a[]=c'), { a: ['b', 'c'] });
    assert.deepStrictEqual(parse('a[]=b&a=c'), { a: ['b', 'c'] });
    assert.deepStrictEqual(parse('a[0]=b&a=c'), { a: ['b', 'c'] });
    assert.deepStrictEqual(parse('a=b&a[0]=c'), { a: ['b', 'c'] });

    assert.deepStrictEqual(parse('a[1]=b&a=c', { arrayLimit: 20 }), { a: ['b', 'c'] });
    assert.deepStrictEqual(parse('a[]=b&a=c', { arrayLimit: 0 }), { a: ['b', 'c'] });
    assert.deepStrictEqual(parse('a[]=b&a=c'), { a: ['b', 'c'] });

    assert.deepStrictEqual(parse('a=b&a[1]=c', { arrayLimit: 20 }), { a: ['b', 'c'] });
    assert.deepStrictEqual(parse('a=b&a[]=c', { arrayLimit: 0 }), { a: ['b', 'c'] });
    assert.deepStrictEqual(parse('a=b&a[]=c'), { a: ['b', 'c'] });
  });

  test('parses a nested array', () => {
    assert.deepStrictEqual(parse('a[b][]=c&a[b][]=d'), { a: { b: ['c', 'd'] } });
    assert.deepStrictEqual(parse('a[>=]=25'), { a: { '>=': '25' } });
  });

  test('allows to specify array indices', () => {
    assert.deepStrictEqual(parse('a[1]=c&a[0]=b&a[2]=d'), { a: ['b', 'c', 'd'] });
    assert.deepStrictEqual(parse('a[1]=c&a[0]=b'), { a: ['b', 'c'] });
    assert.deepStrictEqual(parse('a[1]=c', { arrayLimit: 20 }), { a: ['c'] });
    assert.deepStrictEqual(parse('a[1]=c', { arrayLimit: 0 }), { a: { 1: 'c' } });
    assert.deepStrictEqual(parse('a[1]=c'), { a: ['c'] });
  });

  test('limits specific array indices to arrayLimit', () => {
    assert.deepStrictEqual(parse('a[20]=a', { arrayLimit: 20 }), { a: ['a'] });
    assert.deepStrictEqual(parse('a[21]=a', { arrayLimit: 20 }), { a: { 21: 'a' } });

    assert.deepStrictEqual(parse('a[20]=a'), { a: ['a'] });
    assert.deepStrictEqual(parse('a[21]=a'), { a: { 21: 'a' } });
  });

  test('supports keys that begin with a number', () => {
    assert.deepStrictEqual(parse('a[12b]=c'), { a: { '12b': 'c' } });
  });

  test('supports encoded = signs', () => {
    assert.deepStrictEqual(parse('he%3Dllo=th%3Dere'), { 'he=llo': 'th=ere' });
  });

  test('is ok with url encoded strings', () => {
    assert.deepStrictEqual(parse('a[b%20c]=d'), { a: { 'b c': 'd' } });
    assert.deepStrictEqual(parse('a[b]=c%20d'), { a: { b: 'c d' } });
  });

  test('allows brackets in the value', () => {
    assert.deepStrictEqual(parse('pets=["tobi"]'), { pets: '["tobi"]' });
    assert.deepStrictEqual(parse('operators=[">=", "<="]'), { operators: '[">=", "<="]' });
  });

  test('allows empty values', () => {
    assert.deepStrictEqual(parse(''), {});
    assert.deepStrictEqual(parse(null as any), {});
    assert.deepStrictEqual(parse(undefined as any), {});
  });

  test('transforms arrays to objects', () => {
    assert.deepStrictEqual(parse('foo[0]=bar&foo[bad]=baz'), { foo: { 0: 'bar', bad: 'baz' } });
    assert.deepStrictEqual(parse('foo[bad]=baz&foo[0]=bar'), { foo: { bad: 'baz', 0: 'bar' } });
    assert.deepStrictEqual(parse('foo[bad]=baz&foo[]=bar'), { foo: { bad: 'baz', 0: 'bar' } });
    assert.deepStrictEqual(parse('foo[]=bar&foo[bad]=baz'), { foo: { 0: 'bar', bad: 'baz' } });
    assert.deepStrictEqual(parse('foo[bad]=baz&foo[]=bar&foo[]=foo'), {
      foo: { bad: 'baz', 0: 'bar', 1: 'foo' },
    });
    assert.deepStrictEqual(parse('foo[0]=bar&foo[bad]=baz&foo[1]=foo'), {
      foo: { 0: 'bar', bad: 'baz', 1: 'foo' },
    });
  });

  test('transforms arrays to objects (dot notation)', () => {
    assert.deepStrictEqual(
      parse('foo[0].baz=bar&fool.bad=baz', { allowDots: true }),
      { foo: [{ baz: 'bar' }], fool: { bad: 'baz' } }
    );
    assert.deepStrictEqual(parse('foo[0].baz=bar&fool.bad.boo=baz', { allowDots: true }), {
      foo: [{ baz: 'bar' }],
      fool: { bad: { boo: 'baz' } },
    });
    assert.deepStrictEqual(parse('foo[0][0].baz=bar&fool.bad=baz', { allowDots: true }), {
      foo: [[{ baz: 'bar' }]],
      fool: { bad: 'baz' },
    });
    assert.deepStrictEqual(parse('foo[0].baz[0]=15&foo[0].bar=2', { allowDots: true }), {
      foo: [{ baz: ['15'], bar: '2' }],
    });
  });

  test('can add keys to objects', () => {
    assert.deepStrictEqual(parse('a[b]=c&a=d'), { a: { b: 'c', d: true } });
  });

  test('correctly prunes undefined values when converting an array to an object', () => {
    assert.deepStrictEqual(parse('a[2]=b&a[99999999]=c'), { a: { 2: 'b', 99999999: 'c' } });
  });

  test('supports malformed uri characters', () => {
    assert.deepStrictEqual(parse('{%:%}', { strictNullHandling: true }), { '{%:%}': null });
    assert.deepStrictEqual(parse('{%:%}='), { '{%:%}': '' });
    assert.deepStrictEqual(parse('foo=%:%}'), { foo: '%:%}' });
  });

  test('doesn\'t produce empty keys', () => {
    assert.deepStrictEqual(parse('_r=1&'), { _r: '1' });
  });

  test('cannot access Object prototype', () => {
    parse('constructor[prototype][bad]=bad');
    parse('bad[constructor][prototype][bad]=bad');
    assert.strictEqual(typeof (Object.prototype as any).bad, 'undefined');
  });

  test('parses arrays of objects', () => {
    assert.deepStrictEqual(parse('a[][b]=c'), { a: [{ b: 'c' }] });
    assert.deepStrictEqual(parse('a[0][b]=c'), { a: [{ b: 'c' }] });
  });

  test('allows for empty strings in arrays', () => {
    assert.deepStrictEqual(parse('a[]=b&a[]=&a[]=c'), { a: ['b', '', 'c'] });
    assert.deepStrictEqual(
      parse('a[0]=b&a[1]&a[2]=c&a[19]=', { strictNullHandling: true, arrayLimit: 20 }),
      { a: ['b', null, 'c', ''] }
    );
    assert.deepStrictEqual(
      parse('a[]=b&a[]&a[]=c&a[]=', { strictNullHandling: true, arrayLimit: 0 }),
      { a: ['b', null, 'c', ''] }
    );
    assert.deepStrictEqual(parse('a[0]=b&a[1]=&a[2]=c&a[19]=', { arrayLimit: 20 }), {
      a: ['b', '', 'c', ''],
    });
    assert.deepStrictEqual(parse('a[]=b&a[]=&a[]=c&a[]=', { arrayLimit: 0 }), { a: ['b', '', 'c', ''] });
  });

  test('compacts sparse arrays', () => {
    assert.deepStrictEqual(parse('a[10]=1&a[2]=2', { arrayLimit: 20 }), { a: ['2', '1'] });
    assert.deepStrictEqual(parse('a[1][b][2][c]=1', { arrayLimit: 20 }), {
      a: [{ b: [{ c: '1' }] }],
    });
    assert.deepStrictEqual(parse('a[1][2][3][c]=1', { arrayLimit: 20 }), { a: [[[{ c: '1' }]]] });
    assert.deepStrictEqual(parse('a[1][2][3][c][1]=1', { arrayLimit: 20 }), {
      a: [[[{ c: ['1'] }]]],
    });
  });

  test('parses sparse arrays', () => {
    const result1 = parse('a[4]=1&a[1]=2', { allowSparse: true });
    assert.strictEqual((result1.a as any)[1], '2');
    assert.strictEqual((result1.a as any)[4], '1');

    const result2 = parse('a[1][b][2][c]=1', { allowSparse: true });
    assert.strictEqual((result2.a as any)[1].b[2].c, '1');
  });

  test('parses semi-parsed strings', () => {
    assert.deepStrictEqual(parse({ 'a[b]': 'c' } as any), { a: { b: 'c' } });
    assert.deepStrictEqual(parse({ 'a[b]': 'c', 'a[d]': 'e' } as any), { a: { b: 'c', d: 'e' } });
  });

  test('parses buffers correctly', () => {
    const b = Buffer.from('test');
    assert.deepStrictEqual(parse({ a: b } as any), { a: b });
  });

  test('parses jquery-param strings', () => {
    assert.deepStrictEqual(
      parse('filter[0][]=int1&filter[0][]=val1&filter[0][]=int2&filter[0][]=val2&filter[1][]=int3&filter[1][]=val3'),
      {
        filter: [
          ['int1', 'val1', 'int2', 'val2'],
          ['int3', 'val3'],
        ],
      }
    );
  });

  test('continues parsing when no parent is found', () => {
    assert.deepStrictEqual(parse('[]=&a=b'), { 0: '', a: 'b' });
    assert.deepStrictEqual(parse('[]&a=b', { strictNullHandling: true }), { 0: null, a: 'b' });
    assert.deepStrictEqual(parse('[foo]=bar'), { foo: 'bar' });
  });

  test('does not error when parsing a very long array', () => {
    let str = 'a[]=a';
    while (Buffer.byteLength(str) < 128 * 1024) {
      str += '&' + str;
    }

    assert.doesNotThrow(() => {
      parse(str);
    });
  });

  test('should not throw when a native prototype has an enumerable property', () => {
    (Object.prototype as any).crash = '';
    (Array.prototype as any).crash = '';
    assert.doesNotThrow(() => parse.bind(null, 'a=b'));
    assert.deepStrictEqual(parse('a=b'), { a: 'b' });
    assert.doesNotThrow(() => parse.bind(null, 'a[][b]=c'));
    assert.deepStrictEqual(parse('a[][b]=c'), { a: [{ b: 'c' }] });
    delete (Object.prototype as any).crash;
    delete (Array.prototype as any).crash;
  });

  test('parses a string with an alternative string delimiter', () => {
    assert.deepStrictEqual(parse('a=b;c=d', { delimiter: ';' }), { a: 'b', c: 'd' });
  });

  test('parses a string with an alternative RegExp delimiter', () => {
    assert.deepStrictEqual(parse('a=b; c=d', { delimiter: /[;,] */ }), { a: 'b', c: 'd' });
  });

  test('does not use non-splittable objects as delimiters', () => {
    assert.deepStrictEqual(parse('a=b&c=d', { delimiter: true as any }), { a: 'b', c: 'd' });
  });

  test('allows overriding parameter limit', () => {
    assert.deepStrictEqual(parse('a=b&c=d', { parameterLimit: 1 }), { a: 'b' });
  });

  test('allows setting the parameter limit to Infinity', () => {
    assert.deepStrictEqual(parse('a=b&c=d', { parameterLimit: Infinity }), { a: 'b', c: 'd' });
  });

  test('allows overriding array limit', () => {
    assert.deepStrictEqual(parse('a[0]=b', { arrayLimit: -1 }), { a: { 0: 'b' } });
    assert.deepStrictEqual(parse('a[-1]=b', { arrayLimit: -1 }), { a: { '-1': 'b' } });
    assert.deepStrictEqual(parse('a[0]=b&a[1]=c', { arrayLimit: 0 }), { a: { 0: 'b', 1: 'c' } });
  });

  test('allows disabling array parsing', () => {
    const indices = parse('a[0]=b&a[1]=c', { parseArrays: false });
    assert.deepStrictEqual(indices, { a: { 0: 'b', 1: 'c' } });
    assert.strictEqual(Array.isArray(indices.a), false);

    const emptyBrackets = parse('a[]=b', { parseArrays: false });
    assert.deepStrictEqual(emptyBrackets, { a: { 0: 'b' } });
    assert.strictEqual(Array.isArray(emptyBrackets.a), false);
  });

  test('allows for query string prefix', () => {
    assert.deepStrictEqual(parse('?foo=bar', { ignoreQueryPrefix: true }), { foo: 'bar' });
    assert.deepStrictEqual(parse('foo=bar', { ignoreQueryPrefix: true }), { foo: 'bar' });
    assert.deepStrictEqual(parse('?foo=bar', { ignoreQueryPrefix: false }), { '?foo': 'bar' });
  });

  test('parses an object', () => {
    const input = {
      'user[name]': { 'pop[bob]': 3 },
      'user[email]': null,
    };

    const expected = {
      user: {
        name: { 'pop[bob]': 3 },
        email: null,
      },
    };

    const result = parse(input as any);

    assert.deepStrictEqual(result, expected);
  });

  test('parses string with comma as array divider', () => {
    assert.deepStrictEqual(parse('foo=bar,tee', { comma: true }), { foo: ['bar', 'tee'] });
    assert.deepStrictEqual(parse('foo[bar]=coffee,tee', { comma: true }), {
      foo: { bar: ['coffee', 'tee'] },
    });
    assert.deepStrictEqual(parse('foo=', { comma: true }), { foo: '' });
    assert.deepStrictEqual(parse('foo', { comma: true }), { foo: '' });
    assert.deepStrictEqual(parse('foo', { comma: true, strictNullHandling: true }), { foo: null });
  });

  test('parses values with comma as array divider', () => {
    assert.deepStrictEqual(parse({ foo: 'bar,tee' } as any, { comma: true }), { foo: ['bar', 'tee'] });
    assert.deepStrictEqual(parse({ foo: ['bar', 'tee'] } as any, { comma: true }), { foo: ['bar', 'tee'] });
  });

  test('use different decoder than default', () => {
    const decoder = (str: string) => str;
    assert.deepStrictEqual(parse('a=b', { decoder }), { a: 'b' });
  });

  test('parses with custom encoding', () => {
    assert.deepStrictEqual(parse('a=%A7', { charset: 'iso-8859-1' }), { a: '§' });
  });

  test('throws error with null as the decoder', () => {
    assert.throws(
      () => { parse('a=b', { decoder: null as any }); },
      TypeError
    );
  });

  test('does not mutate the options argument', () => {
    const options = {};
    parse('a[b]=c', options);
    assert.deepStrictEqual(options, {});
  });

  test('throws if an invalid charset is specified', () => {
    assert.throws(
      () => { parse('a=b', { charset: 'foobar' as any }); },
      TypeError
    );
  });

  test('parses an iso-8859-1 string if asked to', () => {
    assert.deepStrictEqual(parse('%A2=%BD', { charset: 'iso-8859-1' }), { '¢': '½' });
  });

  test('respects an explicit charset of utf-8 (the default)', () => {
    assert.deepStrictEqual(parse('%C2%A2=%C2%BD', { charset: 'utf-8' }), { '¢': '½' });
  });

  test('`duplicates` option: "combine"', () => {
    assert.deepStrictEqual(parse('foo=bar&foo=baz'), { foo: ['bar', 'baz'] });
    assert.deepStrictEqual(parse('foo=bar&foo=baz', { duplicates: 'combine' }), { foo: ['bar', 'baz'] });
  });

  test('`duplicates` option: "first"', () => {
    assert.deepStrictEqual(parse('foo=bar&foo=baz', { duplicates: 'first' }), { foo: 'bar' });
  });

  test('`duplicates` option: "last"', () => {
    assert.deepStrictEqual(parse('foo=bar&foo=baz', { duplicates: 'last' }), { foo: 'baz' });
  });

  test('throws error when `duplicates` is not valid', () => {
    assert.throws(
      () => { parse('', { duplicates: 'invalid' as any }); },
      TypeError
    );
  });

  test('`allowEmptyArrays` option', () => {
    assert.deepStrictEqual(parse('foo[]', { allowEmptyArrays: true }), { foo: [] });
    assert.deepStrictEqual(parse('foo[]', { allowEmptyArrays: false }), { foo: [''] });
    assert.deepStrictEqual(parse('foo[]'), { foo: [''] });
  });

  test('`throwOnLimitExceeded` option: parameterLimit', () => {
    assert.throws(
      () => { parse('a=1&b=2&c=3&d=4', { parameterLimit: 3, throwOnLimitExceeded: true }); },
      {
        message: 'Parameter limit exceeded. Only 3 parameters allowed.',
        name: 'RangeError',
      }
    );
  });

  test('`throwOnLimitExceeded` option: arrayLimit', () => {
    assert.throws(
      () => { parse('a[1]=b', { arrayLimit: 0, throwOnLimitExceeded: true }); },
      {
        message: 'Array limit exceeded. Only 0 elements allowed in an array.',
        name: 'RangeError',
      }
    );
  });

  test('`strictDepth` option', () => {
    assert.throws(
      () => { parse('a[b][c][d][e][f][g][h][i]=j', { depth: 5, strictDepth: true }); },
      {
        message: 'Input depth exceeded depth option of 5 and strictDepth is true',
        name: 'RangeError',
      }
    );
  });
});
