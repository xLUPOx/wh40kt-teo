// Le 15 mappe del motore sono uguali a quelle dello scenario book: tessere, Copertura, punti, colline, non attraversabili, esplorate, controllate, ingressi, pedine di partenza, obiettivi, iniziativa.
import fs from 'node:fs'; import { apriMotore } from '../comune/motore.mjs';
const qui = new URL('..', import.meta.url).pathname;
const m = await apriMotore(fs.readFileSync(qui + 'motore/motore.wasm')), cat = m.catalogo(), libro = JSON.parse(fs.readFileSync(qui + 'web/dati/scenari.json', 'utf8'));
let prove = 0, errori = 0; const uguale = (a, b, che) => { prove++; if (JSON.stringify(a) !== JSON.stringify(b)) { errori++; console.log('DIVERSO', che, '| motore', JSON.stringify(a), '| libro', JSON.stringify(b)); } };
for (const s of cat.scenari) {
  const n = +s.nome.split(' ')[0], L = libro.find(x => x.n === n), T = Object.fromEntries(L.tessere.map(t => [t.nome, t])), dove = i => s.t[i]?.n;
  uguale(s.t.map(t => t.n).sort(), Object.keys(T).sort(), n + ' tessere');
  for (const t of s.t) { const l = T[t.n], che = `${n} ${t.n} `; if (!l) continue; const x = l.classi.includes('x'), rel = l.altri.filter(a => a.aria === 'relic').length + 0, faro = l.altri.some(a => a.aria === 'beacon'), gen = l.altri.some(a => a.aria === 'generator');
    uguale(!!t.x, x, che + 'non attraversabile'); if (!x) uguale(t.cop, l.cop, che + 'Copertura'); uguale(!!t.h, l.classi.includes('c3') && /^(12|13|14|15)$/.test(String(n)) && L.speciali.some(q => q[0] === 'Hills' && q[1].split(',').join(' ').split(' ').includes(t.n)), che + 'collina');
    uguale(!!t.s0 || !!t.c0, l.classi.includes('s1'), che + 'esplorata dal Player 1'); uguale(!!t.s1 || !!t.c1, l.classi.includes('s2'), che + 'esplorata dal Player 2');
    const ob = l.ob.reduce((a, o) => a + +o.v, 0); uguale(t.pt, L.tipo === 'Salvage' ? l.altri.filter(a => a.aria === 'relic').length * (l.altri.some(a => a.cl.includes('r2')) ? 1 : 1) : ob, che + 'punti' + (faro ? ' (faro)' : gen ? ' (generatore)' : ''));
    uguale([!!t.c0, !!t.c1], [l.ob.some(o => o.cl.includes('k1')), l.ob.some(o => o.cl.includes('k2'))], che + 'controllata all\'inizio'); void rel; }
  for (const lato of [1, 2]) { const ing = {}; for (const t of L.tessere) for (const e of t.ingressi) if (e.lato === lato) ing[e.v] = t.nome; const d = s['dep' + (lato - 1)].map(dove); uguale(d, ing.ALL ? [ing.ALL, ing.ALL] : [ing.A, ing.B], `${n} ingressi Player ${lato}`);
    const ped = {}; for (const [t, v] of L.partenze[lato - 1].pedine) for (const q of v) ped[q] = t; if (ped.SA) uguale(s['sct' + (lato - 1)].map(dove), [ped.SA, ped.SB], `${n} scout Player ${lato}`); uguale(d, [ped.A, ped.B], `${n} fanteria Player ${lato}`); if (ped.HW) uguale(d[0], ped.HW, `${n} armi pesanti Player ${lato}`); if (ped.H) uguale(d[0], ped.H, `${n} eroe Player ${lato}`);
    const dk = L.partenze[lato - 1].mazzo, f = (/Line/.test(dk) ? 1 : 0) | (/Fire support/.test(dk) ? 2 : 0) | (/scout cards start in the supply/.test(dk) ? 4 : 0) | (/Hero/.test(dk) ? 16 : 0); uguale(s.force[lato - 1], f, `${n} aggiunte Player ${lato}`);
    const ini = L.obiettivi.findIndex(o => o.iniziativa); if (lato === 1) uguale(s.init, ini, `${n} iniziativa`); }
  const fari = L.tessere.filter(t => t.altri.some(a => a.aria === 'beacon')).map(t => t.nome)[0]; uguale(s.faro < 0 ? undefined : dove(s.faro), fari, n + ' faro');
}
console.log(`mappe: ${prove} controlli, ${errori} diversi`); process.exit(errori ? 1 : 0);
