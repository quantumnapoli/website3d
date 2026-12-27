// node sites/birillando/test/punteggio.test.mjs
import assert from 'node:assert/strict';
import { frame, corrente, restano, simboli, totale } from '../punteggio.js';
const n = (k, ...v) => Array.from({ length: k }, () => v).flat();
assert.equal(totale(n(12, 10)), 300, 'partita perfetta');
assert.equal(totale(n(21, 5)), 150, 'tutti spare da 5');
assert.equal(totale(n(10, 9, 0)), 90, 'tutti 9 e zero');
assert.equal(totale(n(20, 0)), 0, 'tutti a vuoto');
assert.equal(totale([10, 7, 3, 9, 0, 10, 0, 8, 8, 2, 0, 6, 10, 10, 10, 8, 1]), 167, 'partita mista');
assert.equal(frame([10])[0].totale, null, 'lo strike aspetta i due tiri dopo');
assert.equal(frame([10, 3, 4])[0].totale, 17);
assert.equal(frame([7, 3])[0].totale, null, 'lo spare aspetta un tiro');
assert.deepEqual([corrente([]), corrente([4]), corrente([4, 3]), corrente([10]), corrente(n(12, 10)), corrente(n(20, 0))], [0, 0, 1, 1, 10, 10]);
assert.equal(corrente([...n(9, 10), 10, 10]), 9, 'nel decimo due strike danno il terzo tiro');
assert.deepEqual([restano([]), restano([4]), restano([10]), restano([...n(9, 0, 0), 10]), restano([...n(9, 0, 0), 10, 6]), restano([...n(9, 0, 0), 6, 4])], [10, 6, 10, 10, 4, 10]);
const d = (t) => simboli(frame([...n(9, 0, 0), ...t])[9], 9).join('');
assert.deepEqual([d([10, 10, 10]), d([10, 6, 4]), d([6, 4, 10]), d([10, 0, 10]), d([0, 10, 3]), d([3, 0])], ['XXX', 'X6/', '6/X', 'X–/', '–/3', '3–']);
console.log('punteggio: tutto in ordine');
