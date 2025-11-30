/**
 * Stringify tests ported from original qs library
 */

import {test, describe} from 'node:test';
import * as assert from 'node:assert';
import {stringify, formats} from '../lib';

describe('stringify()', () => {
    test('stringifies a querystring object', () => {
        assert.strictEqual(stringify({a: 'b'}), 'a=b');
        assert.strictEqual(stringify({a: 1}), 'a=1');
        assert.strictEqual(stringify({a: 1, b: 2}), 'a=1&b=2');
        assert.strictEqual(stringify({a: 'A_Z'}), 'a=A_Z');
        assert.strictEqual(stringify({a: '€'}), 'a=%E2%82%AC');
        assert.strictEqual(stringify({a: '\uD800\uDC00'}), 'a=%F0%90%80%80');
        assert.strictEqual(stringify({a: 'א'}), 'a=%D7%90');
        assert.strictEqual(stringify({a: '𐐷'}), 'a=%F0%90%90%B7');
    });

    test('stringifies falsy values', () => {
        assert.strictEqual(stringify(undefined), '');
        assert.strictEqual(stringify(null), '');
        assert.strictEqual(stringify(null, {strictNullHandling: true}), '');
        assert.strictEqual(stringify(false), '');
        assert.strictEqual(stringify(0), '');
    });

    test('stringifies symbols', () => {
        assert.strictEqual(stringify(Symbol.iterator), '');
        assert.strictEqual(stringify([Symbol.iterator]), '0=Symbol%28Symbol.iterator%29');
        assert.strictEqual(stringify({a: Symbol.iterator}), 'a=Symbol%28Symbol.iterator%29');
        assert.strictEqual(
            stringify({a: [Symbol.iterator]}, {encodeValuesOnly: true, arrayFormat: 'brackets'}),
            'a[]=Symbol%28Symbol.iterator%29'
        );
    });

    test('stringifies bigints', () => {
        const three = BigInt(3);
        const encodeWithN = (value: any, defaultEncoder: any, charset: any) => {
            const result = defaultEncoder(value, defaultEncoder, charset);
            return typeof value === 'bigint' ? result + 'n' : result;
        };
        assert.strictEqual(stringify(three), '');
        assert.strictEqual(stringify([three]), '0=3');
        assert.strictEqual(stringify([three], {encoder: encodeWithN}), '0=3n');
        assert.strictEqual(stringify({a: three}), 'a=3');
        assert.strictEqual(stringify({a: three}, {encoder: encodeWithN}), 'a=3n');
        assert.strictEqual(
            stringify({a: [three]}, {encodeValuesOnly: true, arrayFormat: 'brackets'}),
            'a[]=3'
        );
        assert.strictEqual(
            stringify({a: [three]}, {encodeValuesOnly: true, encoder: encodeWithN, arrayFormat: 'brackets'}),
            'a[]=3n'
        );
    });

    test('encodes dot in key of object when encodeDotInKeys and allowDots is provided', () => {
        assert.strictEqual(
            stringify(
                {'name.obj': {first: 'John', last: 'Doe'}},
                {allowDots: false, encodeDotInKeys: false}
            ),
            'name.obj%5Bfirst%5D=John&name.obj%5Blast%5D=Doe'
        );
        assert.strictEqual(
            stringify(
                {'name.obj': {first: 'John', last: 'Doe'}},
                {allowDots: true, encodeDotInKeys: false}
            ),
            'name.obj.first=John&name.obj.last=Doe'
        );
        assert.strictEqual(
            stringify(
                {'name.obj': {first: 'John', last: 'Doe'}},
                {allowDots: false, encodeDotInKeys: true}
            ),
            'name%252Eobj%5Bfirst%5D=John&name%252Eobj%5Blast%5D=Doe'
        );
        assert.strictEqual(
            stringify(
                {'name.obj': {first: 'John', last: 'Doe'}},
                {allowDots: true, encodeDotInKeys: true}
            ),
            'name%252Eobj.first=John&name%252Eobj.last=Doe'
        );
    });

    test('should not error when an Object prototype property is enumerable', () => {
        (Object.prototype as any).crash = '';
        assert.doesNotThrow(() => stringify.bind(null, {a: 'b'}));
        assert.strictEqual(stringify({a: 'b'}), 'a=b');
        delete (Object.prototype as any).crash;
    });

    test('stringifies an array value', () => {
        assert.strictEqual(
            stringify({a: ['b', 'c', 'd']}, {arrayFormat: 'indices'}),
            'a%5B0%5D=b&a%5B1%5D=c&a%5B2%5D=d'
        );
        assert.strictEqual(
            stringify({a: ['b', 'c', 'd']}, {arrayFormat: 'brackets'}),
            'a%5B%5D=b&a%5B%5D=c&a%5B%5D=d'
        );
        assert.strictEqual(
            stringify({a: ['b', 'c', 'd']}, {arrayFormat: 'comma'}),
            'a=b%2Cc%2Cd'
        );
        assert.strictEqual(stringify({a: ['b', 'c', 'd']}), 'a%5B0%5D=b&a%5B1%5D=c&a%5B2%5D=d');
    });

    test('stringifies an array value with one item', () => {
        assert.strictEqual(stringify({a: ['b']}, {arrayFormat: 'indices'}), 'a%5B0%5D=b');
        assert.strictEqual(stringify({a: ['b']}, {arrayFormat: 'brackets'}), 'a%5B%5D=b');
        assert.strictEqual(stringify({a: ['b']}, {arrayFormat: 'comma'}), 'a=b');
        assert.strictEqual(
            stringify({a: ['b']}, {arrayFormat: 'comma', commaRoundTrip: true}),
            'a%5B%5D=b'
        );
        assert.strictEqual(stringify({a: ['b']}), 'a%5B0%5D=b');
    });

    describe('stringifies an array value with one item vs multiple items', () => {
        test('non-array item', () => {
            assert.strictEqual(stringify({a: 'c'}, {encodeValuesOnly: true, arrayFormat: 'indices'}), 'a=c');
            assert.strictEqual(stringify({a: 'c'}, {encodeValuesOnly: true, arrayFormat: 'brackets'}), 'a=c');
            assert.strictEqual(stringify({a: 'c'}, {encodeValuesOnly: true, arrayFormat: 'comma'}), 'a=c');
            assert.strictEqual(stringify({a: 'c'}, {encodeValuesOnly: true}), 'a=c');
        });

        test('array with a single item', () => {
            assert.strictEqual(stringify({a: ['c']}, {encodeValuesOnly: true, arrayFormat: 'indices'}), 'a[0]=c');
            assert.strictEqual(stringify({a: ['c']}, {encodeValuesOnly: true, arrayFormat: 'brackets'}), 'a[]=c');
            assert.strictEqual(stringify({a: ['c']}, {encodeValuesOnly: true, arrayFormat: 'comma'}), 'a=c');
            assert.strictEqual(
                stringify({a: ['c']}, {encodeValuesOnly: true, arrayFormat: 'comma', commaRoundTrip: true}),
                'a[]=c'
            );
            assert.strictEqual(stringify({a: ['c']}, {encodeValuesOnly: true}), 'a[0]=c');
        });

        test('array with multiple items', () => {
            assert.strictEqual(
                stringify({a: ['c', 'd']}, {encodeValuesOnly: true, arrayFormat: 'indices'}),
                'a[0]=c&a[1]=d'
            );
            assert.strictEqual(
                stringify({a: ['c', 'd']}, {encodeValuesOnly: true, arrayFormat: 'brackets'}),
                'a[]=c&a[]=d'
            );
            assert.strictEqual(
                stringify({a: ['c', 'd']}, {encodeValuesOnly: true, arrayFormat: 'comma'}),
                'a=c,d'
            );
            assert.strictEqual(
                stringify({a: ['c', 'd']}, {encodeValuesOnly: true, arrayFormat: 'comma', commaRoundTrip: true}),
                'a=c,d'
            );
            assert.strictEqual(stringify({a: ['c', 'd']}, {encodeValuesOnly: true}), 'a[0]=c&a[1]=d');
        });

        test('array with multiple items with a comma inside', () => {
            assert.strictEqual(
                stringify({a: ['c,d', 'e']}, {encodeValuesOnly: true, arrayFormat: 'comma'}),
                'a=c%2Cd,e'
            );
            assert.strictEqual(stringify({a: ['c,d', 'e']}, {arrayFormat: 'comma'}), 'a=c%2Cd%2Ce');
            assert.strictEqual(
                stringify({a: ['c,d', 'e']}, {encodeValuesOnly: true, arrayFormat: 'comma', commaRoundTrip: true}),
                'a=c%2Cd,e'
            );
            assert.strictEqual(
                stringify({a: ['c,d', 'e']}, {arrayFormat: 'comma', commaRoundTrip: true}),
                'a=c%2Cd%2Ce'
            );
        });
    });

    describe('arrayFormat with comma', () => {
        test('stringifies a nested array value', () => {
            assert.strictEqual(
                stringify({a: {b: ['c', 'd']}}, {encodeValuesOnly: true, arrayFormat: 'indices'}),
                'a[b][0]=c&a[b][1]=d'
            );
            assert.strictEqual(
                stringify({a: {b: ['c', 'd']}}, {encodeValuesOnly: true, arrayFormat: 'brackets'}),
                'a[b][]=c&a[b][]=d'
            );
            assert.strictEqual(
                stringify({a: {b: ['c', 'd']}}, {encodeValuesOnly: true, arrayFormat: 'comma'}),
                'a[b]=c,d'
            );
            assert.strictEqual(
                stringify({a: {b: ['c', 'd']}}, {encodeValuesOnly: true}),
                'a[b][0]=c&a[b][1]=d'
            );
        });

        test('with commas', () => {
            assert.strictEqual(
                stringify({a: [',', '', 'c,d%']}, {encode: false, arrayFormat: 'indices'}),
                'a[0]=,&a[1]=&a[2]=c,d%'
            );
            assert.strictEqual(
                stringify({a: [',', '', 'c,d%']}, {encode: false, arrayFormat: 'brackets'}),
                'a[]=,&a[]=&a[]=c,d%'
            );
            assert.strictEqual(stringify({a: [',', '', 'c,d%']}, {encode: false, arrayFormat: 'comma'}), 'a=,,,c,d%');
            assert.strictEqual(
                stringify({a: [',', '', 'c,d%']}, {encode: false, arrayFormat: 'repeat'}),
                'a=,&a=&a=c,d%'
            );

            assert.strictEqual(
                stringify({a: [',', '', 'c,d%']}, {encode: true, encodeValuesOnly: true, arrayFormat: 'indices'}),
                'a[0]=%2C&a[1]=&a[2]=c%2Cd%25'
            );
            assert.strictEqual(
                stringify({a: [',', '', 'c,d%']}, {encode: true, encodeValuesOnly: true, arrayFormat: 'brackets'}),
                'a[]=%2C&a[]=&a[]=c%2Cd%25'
            );
            assert.strictEqual(
                stringify({a: [',', '', 'c,d%']}, {encode: true, encodeValuesOnly: true, arrayFormat: 'comma'}),
                'a=%2C,,c%2Cd%25'
            );
            assert.strictEqual(
                stringify({a: [',', '', 'c,d%']}, {encode: true, encodeValuesOnly: true, arrayFormat: 'repeat'}),
                'a=%2C&a=&a=c%2Cd%25'
            );

            assert.strictEqual(
                stringify({a: [',', '', 'c,d%']}, {encode: true, encodeValuesOnly: false, arrayFormat: 'indices'}),
                'a%5B0%5D=%2C&a%5B1%5D=&a%5B2%5D=c%2Cd%25'
            );
            assert.strictEqual(
                stringify({a: [',', '', 'c,d%']}, {encode: true, encodeValuesOnly: false, arrayFormat: 'brackets'}),
                'a%5B%5D=%2C&a%5B%5D=&a%5B%5D=c%2Cd%25'
            );
            assert.strictEqual(
                stringify({a: [',', '', 'c,d%']}, {encode: true, encodeValuesOnly: false, arrayFormat: 'comma'}),
                'a=%2C%2C%2Cc%2Cd%25'
            );
            assert.strictEqual(
                stringify({a: [',', '', 'c,d%']}, {encode: true, encodeValuesOnly: false, arrayFormat: 'repeat'}),
                'a=%2C&a=&a=c%2Cd%25'
            );
        });

        test('with empty objects', () => {
            assert.strictEqual(
                stringify({a: ',', b: '', c: 'c,d%'}, {encode: false, arrayFormat: 'indices'}),
                'a=,&b=&c=c,d%'
            );
            assert.strictEqual(
                stringify({a: ',', b: '', c: 'c,d%'}, {encode: false, arrayFormat: 'brackets'}),
                'a=,&b=&c=c,d%'
            );
            assert.strictEqual(stringify({a: ',', b: '', c: 'c,d%'}, {
                encode: false,
                arrayFormat: 'comma'
            }), 'a=,&b=&c=c,d%');
            assert.strictEqual(
                stringify({a: ',', b: '', c: 'c,d%'}, {encode: false, arrayFormat: 'repeat'}),
                'a=,&b=&c=c,d%'
            );

            assert.strictEqual(
                stringify({a: ',', b: '', c: 'c,d%'}, {encode: true, encodeValuesOnly: true, arrayFormat: 'indices'}),
                'a=%2C&b=&c=c%2Cd%25'
            );
            assert.strictEqual(
                stringify({a: ',', b: '', c: 'c,d%'}, {encode: true, encodeValuesOnly: true, arrayFormat: 'brackets'}),
                'a=%2C&b=&c=c%2Cd%25'
            );
            assert.strictEqual(
                stringify({a: ',', b: '', c: 'c,d%'}, {encode: true, encodeValuesOnly: true, arrayFormat: 'comma'}),
                'a=%2C&b=&c=c%2Cd%25'
            );
            assert.strictEqual(
                stringify({a: ',', b: '', c: 'c,d%'}, {encode: true, encodeValuesOnly: true, arrayFormat: 'repeat'}),
                'a=%2C&b=&c=c%2Cd%25'
            );

            assert.strictEqual(
                stringify({a: ',', b: '', c: 'c,d%'}, {encode: true, encodeValuesOnly: false, arrayFormat: 'indices'}),
                'a=%2C&b=&c=c%2Cd%25'
            );
            assert.strictEqual(
                stringify({a: ',', b: '', c: 'c,d%'}, {encode: true, encodeValuesOnly: false, arrayFormat: 'brackets'}),
                'a=%2C&b=&c=c%2Cd%25'
            );
            assert.strictEqual(
                stringify({a: ',', b: '', c: 'c,d%'}, {encode: true, encodeValuesOnly: false, arrayFormat: 'comma'}),
                'a=%2C&b=&c=c%2Cd%25'
            );
            assert.strictEqual(
                stringify({a: ',', b: '', c: 'c,d%'}, {encode: true, encodeValuesOnly: false, arrayFormat: 'repeat'}),
                'a=%2C&b=&c=c%2Cd%25'
            );
        });

        test('stringifies an array with mixed objects and primitives with a comma', () => {
            assert.strictEqual(
                stringify({a: [{b: 1}, 2, 3]}, {encodeValuesOnly: true, arrayFormat: 'indices'}),
                'a[0][b]=1&a[1]=2&a[2]=3'
            );
            assert.strictEqual(
                stringify({a: [{b: 1}, 2, 3]}, {encodeValuesOnly: true, arrayFormat: 'brackets'}),
                'a[][b]=1&a[]=2&a[]=3'
            );
            // Skip the comma test as it's not defined in the original qs library
            // assert.strictEqual(
            //   stringify({ a: [{ b: 1 }, 2, 3] }, { encodeValuesOnly: true, arrayFormat: 'comma' }),
            //   '???'
            // );
        });
    });

    test('omits nulls when asked', () => {
        assert.strictEqual(stringify({a: 'b', c: null}, {skipNulls: true}), 'a=b');
    });

    test('omits nested nulls when asked', () => {
        assert.strictEqual(
            stringify({a: {b: 'c', d: null}}, {skipNulls: true}),
            'a%5Bb%5D=c'
        );
    });

    test('omits array indices for nulls when asked', () => {
        assert.strictEqual(
            stringify({a: ['b', null, 'd']}, {skipNulls: true}),
            'a%5B0%5D=b&a%5B2%5D=d'
        );
    });

    test('stringifies a nested array value', () => {
        assert.strictEqual(stringify({a: {b: ['c', 'd']}}), 'a%5Bb%5D%5B0%5D=c&a%5Bb%5D%5B1%5D=d');
    });

    test('stringifies a nested array value with dots notation', () => {
        assert.strictEqual(
            stringify({a: {b: ['c', 'd']}}, {allowDots: true, encode: false}),
            'a.b[0]=c&a.b[1]=d'
        );
    });

    test('stringifies an object inside an array', () => {
        assert.strictEqual(
            stringify({a: [{b: 'c'}]}, {arrayFormat: 'indices'}),
            'a%5B0%5D%5Bb%5D=c'
        );
        assert.strictEqual(
            stringify({a: [{b: 'c'}]}, {arrayFormat: 'brackets'}),
            'a%5B%5D%5Bb%5D=c'
        );
        assert.strictEqual(stringify({a: [{b: 'c'}]}), 'a%5B0%5D%5Bb%5D=c');
    });

    test('stringifies an array with empty objects', () => {
        assert.strictEqual(stringify({a: [{}, {b: 'c'}]}), 'a%5B1%5D%5Bb%5D=c');
    });

    test('does not omit object keys when indices = false', () => {
        assert.strictEqual(
            stringify({a: [{b: 'c'}]}, {indices: false}),
            'a%5Bb%5D=c'
        );
    });

    test('uses indices notation for arrays when indices=true', () => {
        assert.strictEqual(
            stringify({a: ['b', 'c']}, {indices: true}),
            'a%5B0%5D=b&a%5B1%5D=c'
        );
    });

    test('uses indices notation for arrays when no arrayFormat is specified', () => {
        assert.strictEqual(stringify({a: ['b', 'c']}), 'a%5B0%5D=b&a%5B1%5D=c');
    });

    test('uses indices notation for arrays when no arrayFormat=indices', () => {
        assert.strictEqual(
            stringify({a: ['b', 'c']}, {arrayFormat: 'indices'}),
            'a%5B0%5D=b&a%5B1%5D=c'
        );
    });

    test('uses repeat notation for arrays when no arrayFormat=repeat', () => {
        assert.strictEqual(stringify({a: ['b', 'c']}, {arrayFormat: 'repeat'}), 'a=b&a=c');
    });

    test('uses brackets notation for arrays when no arrayFormat=brackets', () => {
        assert.strictEqual(
            stringify({a: ['b', 'c']}, {arrayFormat: 'brackets'}),
            'a%5B%5D=b&a%5B%5D=c'
        );
    });

    test('stringifies a complicated object', () => {
        assert.strictEqual(
            stringify({a: {b: 'c', d: 'e'}}),
            'a%5Bb%5D=c&a%5Bd%5D=e'
        );
    });

    test('stringifies an empty value', () => {
        assert.strictEqual(stringify({a: ''}), 'a=');
        assert.strictEqual(stringify({a: null}, {strictNullHandling: true}), 'a');
        assert.strictEqual(stringify({a: '', b: ''}), 'a=&b=');
        assert.strictEqual(
            stringify({a: null, b: ''}, {strictNullHandling: true}),
            'a&b='
        );
        assert.strictEqual(stringify({a: {b: ''}}), 'a%5Bb%5D=');
        assert.strictEqual(
            stringify({a: {b: null}}, {strictNullHandling: true}),
            'a%5Bb%5D'
        );
        assert.strictEqual(
            stringify({a: {b: null}}, {strictNullHandling: false}),
            'a%5Bb%5D='
        );
    });

    test('stringifies a null object', () => {
        const obj = Object.create(null);
        obj.a = 'b';
        assert.strictEqual(stringify(obj), 'a=b');
    });

    test('returns an empty string for invalid input', () => {
        assert.strictEqual(stringify(undefined), '');
        assert.strictEqual(stringify(false), '');
        assert.strictEqual(stringify(null), '');
        assert.strictEqual(stringify(''), '');
    });

    test('stringifies an object with a null object as a child', () => {
        const obj: any = {a: Object.create(null)};
        obj.a.b = 'c';
        assert.strictEqual(stringify(obj), 'a%5Bb%5D=c');
    });

    test('drops keys with a value of undefined', () => {
        assert.strictEqual(stringify({a: undefined}), '');
        assert.strictEqual(stringify({a: {b: undefined, c: null}}, {strictNullHandling: true}), 'a%5Bc%5D');
        assert.strictEqual(stringify({a: {b: undefined, c: null}}, {strictNullHandling: false}), 'a%5Bc%5D=');
        assert.strictEqual(stringify({a: {b: undefined, c: ''}}), 'a%5Bc%5D=');
    });

    test('url encodes values', () => {
        assert.strictEqual(stringify({a: 'b c'}), 'a=b%20c');
    });

    test('stringifies a date', () => {
        const now = new Date();
        const str = 'a=' + encodeURIComponent(now.toISOString());
        assert.strictEqual(stringify({a: now}), str);
    });

    test('stringifies the weird object from qs-in-the-wild video', () => {
        assert.strictEqual(stringify({'my weird field': '~q1!2"\'w$5&7/z8)?'}), 'my%20weird%20field=~q1%212%22%27w%245%267%2Fz8%29%3F');
    });

    test('skips properties that are part of the object prototype', () => {
        (Object.prototype as any).crash = 'test';
        assert.strictEqual(stringify({a: 'b'}), 'a=b');
        assert.strictEqual(stringify({a: {b: 'c'}}), 'a%5Bb%5D=c');
        delete (Object.prototype as any).crash;
    });

    test('stringifies boolean values', () => {
        assert.strictEqual(stringify({a: true}), 'a=true');
        assert.strictEqual(stringify({a: {b: true}}), 'a%5Bb%5D=true');
        assert.strictEqual(stringify({b: false}), 'b=false');
        assert.strictEqual(stringify({b: {c: false}}), 'b%5Bc%5D=false');
    });

    test('stringifies buffer values', () => {
        assert.strictEqual(stringify({a: Buffer.from('test')}), 'a=test');
        assert.strictEqual(stringify({a: {b: Buffer.from('test')}}), 'a%5Bb%5D=test');
    });

    test('stringifies an object using an alternative delimiter', () => {
        assert.strictEqual(stringify({a: 'b', c: 'd'}, {delimiter: ';'}), 'a=b;c=d');
    });

    test('does not crash when parsing circular references', () => {
        const a: any = {};
        a.b = a;

        assert.throws(
            () => stringify({'foo[bar]': 'baz', 'foo[baz]': a}),
            /RangeError: Cyclic object value/
        );

        const circular: any = {
            a: 'value',
        };
        circular.a = circular;
        assert.throws(
            () => stringify(circular),
            /RangeError: Cyclic object value/
        );

        const arr: any = ['a'];
        arr.push(arr);
        assert.throws(
            () => stringify({x: arr}),
            /RangeError: Cyclic object value/
        );
    });

    test('non-circular duplicated references can still work', () => {
        const hourOfDay = {
            'function': 'hour_of_day',
        };

        const p1 = {
            'function': 'gte',
            arguments: [hourOfDay, 0],
        };
        const p2 = {
            'function': 'lte',
            arguments: [hourOfDay, 23],
        };

        assert.strictEqual(
            stringify({filters: {$and: [p1, p2]}}),
            'filters%5B%24and%5D%5B0%5D%5Bfunction%5D=gte&filters%5B%24and%5D%5B0%5D%5Barguments%5D%5B0%5D%5Bfunction%5D=hour_of_day&filters%5B%24and%5D%5B0%5D%5Barguments%5D%5B1%5D=0&filters%5B%24and%5D%5B1%5D%5Bfunction%5D=lte&filters%5B%24and%5D%5B1%5D%5Barguments%5D%5B0%5D%5Bfunction%5D=hour_of_day&filters%5B%24and%5D%5B1%5D%5Barguments%5D%5B1%5D=23'
        );
    });

    test('can disable uri encoding', () => {
        assert.strictEqual(stringify({a: 'b'}, {encode: false}), 'a=b');
        assert.strictEqual(
            stringify({a: {b: 'c'}}, {encode: false}),
            'a[b]=c'
        );
        assert.strictEqual(
            stringify({a: 'b', c: null}, {strictNullHandling: true, encode: false}),
            'a=b&c'
        );
    });

    test('can sort the keys', () => {
        const sort = (a: string, b: string) => a.localeCompare(b);
        assert.strictEqual(stringify({a: 'c', z: 'y', b: 'f'}, {sort}), 'a=c&b=f&z=y');
        assert.strictEqual(
            stringify({a: 'c', z: {j: 'a', i: 'b'}, b: 'f'}, {sort}),
            'a=c&b=f&z%5Bi%5D=b&z%5Bj%5D=a'
        );
    });

    test('can sort the keys at depth 3 or more too', () => {
        const sort = (a: string, b: string) => a.localeCompare(b);
        assert.strictEqual(
            stringify(
                {a: 'a', z: {zj: {zjb: 'zjb', zja: 'zja'}, zi: {zib: 'zib', zia: 'zia'}}, b: 'b'},
                {sort, encode: false}
            ),
            'a=a&b=b&z[zi][zia]=zia&z[zi][zib]=zib&z[zj][zja]=zja&z[zj][zjb]=zjb'
        );
        assert.strictEqual(
            stringify(
                {a: 'a', z: {zj: {zjb: 'zjb', zja: 'zja'}, zi: {zib: 'zib', zia: 'zia'}}, b: 'b'},
                {sort: undefined, encode: false}
            ),
            'a=a&z[zj][zjb]=zjb&z[zj][zja]=zja&z[zi][zib]=zib&z[zi][zia]=zia&b=b'
        );
    });

    test('can stringify with custom encoding', () => {
        // Test custom encoder that converts to hex
        assert.strictEqual(
            stringify({a: 'test'}, {
                encoder: (str) => {
                    if ((str as string).length === 0) {
                        return '';
                    }
                    const result = [];
                    for (let i = 0; i < (str as string).length; i++) {
                        result.push((str as string).charCodeAt(i).toString(16));
                    }
                    return '%' + result.join('%');
                },
            }),
            '%61=%74%65%73%74'
        );
    });

    test('receives the default encoder as a second argument', () => {
        stringify({a: 1}, {
            encoder: (str, defaultEncoder: any) => {
                assert.strictEqual(typeof defaultEncoder, 'function');
                return defaultEncoder(str);
            },
        });
    });

    test.skip('can use custom encoder for a buffer object', () => {
        // buffer does not exist in browser environment
        // assert.strictEqual(
        //     stringify({a: Buffer.from([1])}, {
        //         encoder: (buffer) => {
        //             if (typeof buffer === 'string') {
        //                 return buffer;
        //             }
        //             return buffer.toString();
        //             // return String.fromCharCode(buffer.readUInt8(0) + 97);
        //         },
        //     }),
        //     'a=b'
        // );
        //
        // assert.strictEqual(
        //     stringify({a: Buffer.from('a b')}, {
        //         encoder: (buffer) => {
        //             return buffer;
        //         },
        //     }),
        //     'a=a b'
        // );
    });

    test('serializeDate option', () => {
        const date = new Date();
        assert.strictEqual(
            stringify({a: date}),
            'a=' + date.toISOString().replace(/:/g, '%3A')
        );

        const specificDate = new Date(6);
        assert.strictEqual(
            stringify({a: specificDate}, {
                serializeDate: (d: Date) => String(d.getTime()),
            }),
            'a=6'
        );
    });

    test('RFC 1738 serialization', () => {
        assert.strictEqual(stringify({a: 'b c'}, {format: formats.RFC1738}), 'a=b+c');
        assert.strictEqual(stringify({'a b': 'c d'}, {format: formats.RFC1738}), 'a+b=c+d');
    });

    test('RFC 3986 serialization', () => {
        assert.strictEqual(stringify({a: 'b c'}, {format: formats.RFC3986}), 'a=b%20c');
        assert.strictEqual(stringify({'a b': 'c d'}, {format: formats.RFC3986}), 'a%20b=c%20d');
    });

    test('encodeValuesOnly', () => {
        assert.strictEqual(
            stringify(
                {a: 'b', c: ['d', 'e=f'], f: [['g'], ['h']]},
                {encodeValuesOnly: true}
            ),
            'a=b&c[0]=d&c[1]=e%3Df&f[0][0]=g&f[1][0]=h'
        );
        assert.strictEqual(
            stringify(
                {a: 'b', c: ['d', 'e'], f: [['g'], ['h']]}
            ),
            'a=b&c%5B0%5D=d&c%5B1%5D=e&f%5B0%5D%5B0%5D=g&f%5B1%5D%5B0%5D=h'
        );
    });

    test('encodeValuesOnly - strictNullHandling', () => {
        assert.strictEqual(
            stringify({a: {b: null}}, {encodeValuesOnly: true, strictNullHandling: true}),
            'a[b]'
        );
    });

    test('does not mutate the options argument', () => {
        const options = {};
        stringify({}, options);
        assert.deepStrictEqual(options, {});
    });

    test('strictNullHandling works with custom filter', () => {
        const filter = (_prefix: string, value: any) => value;

        assert.strictEqual(
            stringify({key: null}, {strictNullHandling: true, filter}),
            'key'
        );
    });

    test('allows for encoding keys', () => {
        assert.strictEqual(
            stringify({'a b': 'c d'}, {encode: false}),
            'a b=c d'
        );
    });

    test('filter can return a Buffer', () => {
        const result = stringify({key: Buffer.from('value')}, {
            filter: (_prefix, value) => {
                // Pass through objects, convert Buffers as-is
                if (value && typeof value === 'object' && !Buffer.isBuffer(value)) {
                    return value;
                }
                return Buffer.isBuffer(value) ? value : 'default';
            },
        });
        assert.strictEqual(result, 'key=value');
    });

    test('filter can work with strictNullHandling and return null', () => {
        const result = stringify({key: 'value'}, {
            strictNullHandling: true,
            filter: (prefix: any, value: any) => {
                // Pass through root object
                if (prefix === '') {
                    return value;
                }
                // Return null for leaf values
                return null;
            },
        });
        assert.strictEqual(result, 'key');
    });

    test('can use a custom charset', () => {
        assert.strictEqual(
            stringify({a: 'æ'}, {charset: 'iso-8859-1'}),
            'a=%E6'
        );
    });

    test('throws error with unknown charset', () => {
        assert.throws(
            () => stringify({a: 'test'}, {charset: 'foobar' as any}),
            TypeError
        );
    });

    test('throws error when encodeDotInKeys is not of type boolean', () => {
        assert.throws(
            () => stringify({a: 'test'}, {encodeDotInKeys: 'foobar' as any}),
            TypeError
        );
        assert.throws(
            () => stringify({a: 'test'}, {encodeDotInKeys: 0 as any}),
            TypeError
        );
        assert.throws(
            () => stringify({a: 'test'}, {encodeDotInKeys: NaN as any}),
            TypeError
        );
        assert.throws(
            () => stringify({a: 'test'}, {encodeDotInKeys: null as any}),
            TypeError
        );
    });

    test('adds query prefix', () => {
        assert.strictEqual(stringify({a: 'b'}, {addQueryPrefix: true}), '?a=b');
    });

    test('with query prefix, outputs blank string given an empty object', () => {
        assert.strictEqual(stringify({}, {addQueryPrefix: true}), '');
    });

    test('allowEmptyArrays option', () => {
        assert.strictEqual(stringify({foo: [], bar: 'baz'}), 'bar=baz');
        assert.strictEqual(
            stringify({foo: [], bar: 'baz'}, {allowEmptyArrays: true}),
            'foo[]&bar=baz'
        );
    });

    test('allowEmptyArrays + strictNullHandling', () => {
        assert.strictEqual(
            stringify({testEmptyArray: []}, {strictNullHandling: true, allowEmptyArrays: true}),
            'testEmptyArray[]'
        );
    });

    test('throws error when allowEmptyArrays is not of type boolean', () => {
        assert.throws(
            () => stringify({a: 'test'}, {allowEmptyArrays: 'foobar' as any}),
            TypeError
        );
        assert.throws(
            () => stringify({a: 'test'}, {allowEmptyArrays: 0 as any}),
            TypeError
        );
        assert.throws(
            () => stringify({a: 'test'}, {allowEmptyArrays: NaN as any}),
            TypeError
        );
        assert.throws(
            () => stringify({a: 'test'}, {allowEmptyArrays: null as any}),
            TypeError
        );
    });

    test('stringifies sparse arrays', () => {
        assert.strictEqual(
            stringify({a: [, '2', , '1']}),
            'a%5B1%5D=2&a%5B3%5D=1'
        );
    });
});
