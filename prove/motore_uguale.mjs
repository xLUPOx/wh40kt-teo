// Il motore in WebAssembly gioca le stesse partite del simulatore corretto (rule.libro=1, mazzi approvati e carte come sono stampate): stessa impronta (vincitore, round, stato finale e conteggi di tutta la partita).
// E la partita giocata un comando alla volta, come online, finisce nello stesso stato. Uso: node prove/motore_uguale.mjs [parte] [parti]
import fs from 'node:fs'; import { apriMotore } from '../comune/motore.mjs';
const qui = new URL('..', import.meta.url).pathname, parte = +(process.argv[2] || 0), parti = +(process.argv[3] || 1), passi = +(process.argv[4] || 4);
const m = await apriMotore(fs.readFileSync(qui + 'motore/motore.wasm')); let n = 0, no = 0, p2 = 0, np = 0;
const righe = fs.readFileSync(qui + 'prove/dati/impronte_native.txt', 'utf8').trim().split('\n').filter((_, i) => i % parti === parte);
for (const [i, r] of righe.entries()) { const [sc, a, b, s, v, h] = r.split(' '), q = m.provaPartita(+sc, +a, +b, +s); n++; if (q.vince !== +v || q.impronta !== h) { no++; console.log('DIVERSA', r, q); }
  if (i % passi === 0) { const x = m.provaPartita(+sc, +a, +b, +s, 0), y = m.provaPassi(+sc, +a, +b, +s); p2++; if (x.impronta !== y.impronta) { np++; console.log('PASSI DIVERSI', r, x, y); } } }
console.log(`motore: ${n} partite uguali al simulatore meno ${no}; a passi ${p2} meno ${np}`); process.exit(no || np ? 1 : 0);
