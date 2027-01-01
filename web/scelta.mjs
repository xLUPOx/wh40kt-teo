// La scelta di una mossa, un click alla volta. Parte da tutte le mosse possibili (le manda il motore) e a ogni click tiene quelle che restano.
// Una mossa e' una fila di aspetti: carta, casella, abilita', dove entra, chi agisce, dove va, che cosa colpisce. Quelli con una sola risposta si scelgono da soli, ma il bersaglio lo clicca sempre chi gioca.
import { C, K, quanteReclute, tipoReclute, bit } from '../comune/partita.mjs';
import { tessera, unita, carta, nomeAzione, prob, datiCarta, vicine } from '../comune/testi.mjs';
const T = (n, t, x = {}) => ({ n, v: 't' + t, tipo: 'tessera', t, ...x }), U = (n, l, u, x = {}) => ({ n, v: 'u' + l + '-' + u, tipo: 'unita', l, u, ...x }), W = (n, v, testo, x = {}) => ({ n, v: 'w' + v, tipo: 'testo', testo, ...x }), Q = (n, k, x = {}) => ({ n, v: 'k' + k, tipo: 'carta', k, ...x });
const TESSERA = new Set([K.GRENADE, K.BOMB, K.AREAS, K.TILES]);
// il nome di una strada: le tessere di mezzo
const perDove = (x, via, porta) => (porta ? 'Dal Portal' : '') + (via.length > 1 ? (porta ? ', per ' : 'Per ') + via.slice(0, -1).map(t => tessera(x, t)).join(' e ') : porta ? '' : 'Dritto');
// Scout prende una Fog of War per ogni tessera nuova: quante ne costa una strada
export const nebbia = n => n ? n + ' Fog of War' : 'niente Fog of War';
// una strada che salta fra due tessere che non si toccano passa da un Portal: non e' un pericolo, ma va detto
const salti = (x, da, via) => via.reduce((n, t, i) => n + !vicine(x, i ? via[i - 1] : da, t), 0);

export class Scelta {
  // v: la vista mandata dal server, con ops; l: il mio lato; x: contesto dei nomi
  constructor(v, l, x) {
    this.v = v; this.l = l; this.x = x; this.st = v.st; this.ops = v.ops || []; this.sosp = this.st.lati[l].sospesi.at(-1) || null; this.tutte = []; this.ops.forEach((q, i) => { for (const F of this.aspetti(q[0])) this.tutte.push({ i, o: q[0], h: q[1], F }); }); this.azzera(); }
  azzera() { this.att = this.tutte; this.fatti = new Map(); this.masch = null; this.rec = null; this.passi = 0; this.passate = []; if (!this.sosp) return; if (this.ordine) { const v = this.tutte.filter(e => e.o[C.k] !== K.SKIP && e.o[C.k] !== K.READYSELF); if (v.length) this.att = v; return; } this.fatti.set('carta', this.sosp[1]); if (![0, 1].includes(this.sosp[0])) this.att = this.att.filter(e => e.o[C.k] !== K.SKIP); this.avanza(); }
  // Order: ogni azione parte da una carta che resta in mano, quindi si sceglie prima la carta
  get ordine() { return this.sosp?.[0] === 6; }
  get inCorso() { return this.fatti.has('cella') || !!this.sosp; }
  // la casella della carta (o la riga del Fate Die) da cui viene una mossa
  cella(o) { const k = o[C.k]; if (k === K.HUNKER) return 'hunker'; if (k === K.READYSELF) return 'rialza'; if (k === K.SKIP) return 'salta'; if (this.sosp && ![0, 1, 6].includes(this.sosp[0])) return 'segue'; const c = o[C.card] >= 0 ? datiCarta(this.x, this.l, o[C.card], this.st) : null, up = o[C.flags] & 1; if (up && c?.up[o[C.ru]]?.[1] >= 0) return 'ru' + o[C.ru]; if (o[C.ai] >= 0) return 'az' + o[C.ai]; const z = c ? c.a.findIndex(a => a[0] === k || a[0] === K.MOVE || a[0] === K.GMOVE) : -1; return 'az' + Math.max(0, z); }
  aspetti(o) {
    const { l, st, x } = this, j = 1 - l, k = o[C.k], np = o[C.np], fl = o[C.flags], port = fl >> 3 & 1, F = [{ n: 'carta', v: 'k' + o[C.card], tipo: 'carta', k: o[C.card] }, { n: 'cella', v: this.cella(o), tipo: 'cella' }], u = o[C.u], L = st.lati[l], cd = o[C.card] >= 0 ? datiCarta(x, l, o[C.card], st) : null; const qui = () => o[C.place] >= 0 ? o[C.place] : u >= 0 && L.u[u] ? L.u[u][0] : -1;
    if (k === K.HUNKER || k === K.SKIP) return [F]; const up = cd?.up[o[C.ru]]; if (x.f[l].sigla === 'CHA' && !(fl >> 2 & 1) && cd?.up.some(q => q[1] < 0)) F.push(W('fate', fl & 1, fl & 1 && up && up[1] < 0 ? 'Con il Fate Die: 2 Favor' : 'Senza Fate Die', { auto: 1 }));
    if (o[C.cost] !== 0) F.push({ n: 'abilita', v: 'a' + o[C.cost] + ':' + k, tipo: 'abilita', costo: o[C.cost], auto: o[C.cost] < 0 ? 1 : 0, k, testo: o[C.cost] > 0 ? `${nomeAzione(x, k, o[C.x])} (${o[C.cost]})` : nomeAzione(x, k, o[C.x]) }); if (o[C.place] >= 0) F.push(T('entra', o[C.place], { auto: 1 })); const piu = u >= 0 && x.f[l].unita[u].slot > 1; if (k === K.READYSELF) { F.push(U('chi', l, u, { auto: 1 })); return [F]; }
    if (u >= 0 && (piu || (o[C.cost] !== 0 && [K.CHARGE].includes(k)) || this.sosp?.[0] === 3 || this.sosp?.[0] === 7) && k !== K.GMOVE) F.push(U('chi', l, u, { auto: 1 }));
    const via = Array.from({ length: np }, (_, z) => o[C.p0 + z]), da = k === K.GUIDE ? L.u[o[C.tu]]?.[0] : qui(), va = (nome, base) => { const fine = np ? via[np - 1] : base, porta = np && base >= 0 && x.f[l].sigla === 'AEL' ? salti(x, base, via) : 0, ris = Math.max(0, o[C.ris] - porta); F.push(T(nome, fine, { resta: !np, via, da: base, ris, porta })); if (np) { const nuove = this.esplora(o) ? new Set(via.filter(t => !L.mk[t] && !x.sc.t[t].x)).size : -1; const fog = Math.min(nuove, L.riserva[x.f[l].carte.findIndex(c => c.cat === 8)] ?? nuove); F.push(W('strada', via.join('>'), perDove(x, via, porta) + (nuove < 0 ? '' : ': ' + nebbia(fog)), { auto: 1, via, da: base, ris, porta, migliore: 1, nuove, fog })); } }, colpo = () => F.push(port ? { ...T('bersaglio', o[C.tt], { portal: 1 }), v: 'p' + o[C.tt] } : o[C.tu] >= 0 ? U('bersaglio', j, o[C.tu]) : T('bersaglio', o[C.tt]));
    switch (k) {
      case K.MOVE: case K.STALK: case K.CUT: case K.SCOUT: case K.EXPLORE: case K.LEAD: va('mossa', da); break; case K.GUIDE: F.push(U('chi', l, o[C.tu], { auto: 1 })); va('mossa', da); break; case K.TELEPORT: F.push(U('chi', l, o[C.tu], { auto: 1 })); F.push(T('mossa', o[C.tt], { via: [o[C.tt]], da: L.u[o[C.tu]]?.[0] ?? da })); break; case K.JUMP: F.push(T('mossa', o[C.tt], { resta: !np, via, da, ris: o[C.ris] })); if (np) F.push(W('strada', via.join('>'), perDove(x, via), { auto: 1, via, da, ris: o[C.ris], migliore: 1 })); break;
      case K.ASSAULT: case K.BACKSTEP: F.push(W('attacco', o[C.k2] + ':' + o[C.x2], nomeAzione(x, o[C.k2], o[C.x2]), { auto: 1 })); va('mossa', da); colpo(); break; case K.REPO: F.push(W('attacco', o[C.k2] + ':' + o[C.x2], nomeAzione(x, o[C.k2], o[C.x2]), { auto: 1 })); colpo(); va('mossa', o[C.ct] >= 0 ? o[C.ct] : da); break;
      case K.INSPIRE: case K.FORCE: F.push(Q('prima', o[C.tu])); if (o[C.x] > 1 || o[C.tt] >= 0) F.push(o[C.tt] >= 0 ? Q('seconda', o[C.tt]) : W('seconda', '-', 'Solo questa', { auto: 1 })); break; case K.READY: if (!o[C.mask]) F.push(U('chi', l, o[C.tu])); break; case K.OATH: case K.PRECON: F.push(U('bersaglio', j, o[C.tu])); break; case K.JUICE: case K.PACT: F.push(U('bersaglio', l, o[C.tu])); break;
      case K.MARKL: if (o[C.tt] < 0) return [[...F, U('uno', j, o[C.tu]), ...(o[C.x] > 1 ? [W('due', '-', 'Solo questa', { auto: 1 })] : [])]]; return [[o[C.tu], o[C.tt]], [o[C.tt], o[C.tu]]].map(([a, b]) => [...F, U('uno', j, a), U('due', j, b)]);
      case K.OVERWATCH: F.push(T('bersaglio', o[C.tt])); break; case K.MINE: { const b = (n, t) => ({ n, v: 'b' + t, tipo: 'bordo', a: da, b: t }); if (o[C.ct] < 0 || o[C.ct] === o[C.tt]) return [[...F, b('uno', o[C.tt]), W('due', '-', 'Solo questa', { auto: 1 })]]; return [[o[C.tt], o[C.ct]], [o[C.ct], o[C.tt]]].map(([a, c]) => [...F, b('uno', a), b('due', c)]); }
      case K.PORTAL: if (o[C.tt] < 0) F.push(T('dove', o[C.ct], { portal: 1 }), W('come', 'chiudi', 'Chiudi questo Portal', { auto: 1 })); else F.push(T('dove', o[C.tt]), o[C.ct] >= 0 ? W('come', 'sposta' + o[C.ct], 'Sposta qui quello in ' + tessera(x, o[C.ct]), { auto: 1 }) : W('come', 'apri', 'Aprine uno nuovo', { auto: 1 })); break;
      case K.SPAWN: if (o[C.tt] >= 0) { if (o[C.ct] >= 0 && o[C.ct] !== o[C.tt]) return [[o[C.tt], o[C.ct]], [o[C.ct], o[C.tt]]].map(([a, b]) => [...F, T('uno', a, { auto: 1 }), T('due', b, { auto: 1 })]); F.push(T('uno', o[C.tt], { auto: 1 })); if (o[C.ct] >= 0) F.push(T('due', o[C.ct], { auto: 1 })); } break; case K.MUSTER: if (o[C.tt] >= 0) F.push(T('dove', o[C.tt], { auto: 1 })); break; case K.PUTBACK: F.push(Q('rimetti', o[C.x])); break;
      default: if (k >= K.ATTACK && k <= K.TILES) colpo(); }
    return [F]; }

  // ---- le celle usabili di una carta: Map(cella -> mosse)
  celle(k) { const m = new Map(); for (const e of this.tutte) if (e.o[C.card] === k) { const c = this.cella(e.o); (m.get(c) || m.set(c, []).get(c)).push(e); } return m; }
  carteUtili() { const s = new Set(); for (const e of this.tutte) if (e.o[C.k] !== K.HUNKER && e.o[C.k] !== K.SKIP) s.add(e.o[C.card]); return s; }
  // le carte che fanno agire una mia pedina
  perUnita(u) { const s = new Set(); for (const e of this.tutte) if (e.o[C.u] === u && e.o[C.k] !== K.HUNKER) s.add(e.o[C.card]); return s; }
  inizia(k, cella) { const r = this.tutte.filter(e => e.o[C.card] === k && this.cella(e.o) === cella); if (!r.length) return null; this.att = r; this.fatti = new Map([['carta', k], ['cella', cella]]); this.masch = null; this.rec = null; this.passi = 1; this.passate = []; return this.avanza(); }
  valori(n) { const m = new Map(); for (const e of this.att) { const f = e.F.find(f => f.n === n); if (f && !m.has(f.v)) m.set(f.v, f); } return [...m.values()]; }
  prossimo() { for (const e of this.att) for (const f of e.F) if (!this.fatti.has(f.n)) return f.n; return null; }
  // va avanti finche' c'e' una sola risposta; rende la mossa pronta, oppure null se serve un click
  avanza() { for (let g = 0; g < 12; g++) { const n = this.prossimo(); if (!n) return this.pronta(); const v = this.valori(n); if (n === 'strada' && v.length > 1) { const s = this.stradaSola(v); if (s) { this.prendi(n, s.v); continue; } } if (v.length === 1 && v[0].auto) { this.prendi(n, v[0].v); continue; } if (n === 'carta' || n === 'cella') { if (v.length === 1 && this.sosp && ![0, 1, 6].includes(this.sosp[0])) { this.prendi(n, v[0].v); continue; } return null; } return null; } return null; }
  // con Scout la strada decide anche quali tessere esplori: allora la sceglie chi gioca
  piuEsplorate(s) { if (!this.esplora(this.att[0].o)) return false; const mk = this.st.lati[this.l].mk; return new Set(s.map(f => [...new Set(f.via.filter(t => !mk[t]))].sort().join())).size > 1; }
  // un movimento che esplora: Scout, Explore, o Assault e Backstep con Scout sulla carta
  esplora(o) { const k = o[C.k]; return k === K.SCOUT || k === K.EXPLORE || [K.ASSAULT, K.BACKSTEP].includes(k) && !!datiCarta(this.x, this.l, o[C.card], this.st)?.a.some(a => a[0] === K.SCOUT); }
  // fra piu' strade ce n'e' una sola da prendere quando le altre sono solo piu' pericolose, e non esplorano altro. Rende quella, oppure niente
  stradaSola(v) { const s = v.filter(f => !f.ris && !f.porta); return s.length && s.length < v.length && !this.piuEsplorate(v) ? s.sort((a, b) => a.via.length - b.via.length)[0] : null; }
  // le strade fra cui si dovra' scegliere per andare in una tessera, per farle vedere prima del click
  strade(f) { const s = [this.att, this.fatti]; this.fatti = new Map(this.fatti); this.prendi(f.n, f.v); const v = this.prossimo() === 'strada' ? this.valori('strada') : [], r = v.length > 1 && !this.stradaSola(v) ? v : []; [this.att, this.fatti] = s; return r; }
  prendi(n, v) { this.att = this.att.filter(e => { const f = e.F.find(f => f.n === n); return !f || f.v === v; }); this.fatti.set(n, v); }
  // un click su un valore di uno degli aspetti aperti. 'passa7': la strada passa (anche) dalla tessera 7
  scegli(v) { const p = /^passa(\d+)$/.exec(v); if (p) { this.passate.push(+p[1]); this.passi++; const r = this.valori('strada').filter(f => this.passaDi(f)); return r.length === 1 ? this.scegli(r[0].v) : { ok: r.length > 0, mossa: null }; } for (const n of this.aperti()) if (this.valori(n).some(f => f.v === v)) { this.prendi(n, v); this.passi++; return { ok: true, mossa: this.avanza() }; } return { ok: false }; }
  // nell'Assault si puo' cliccare prima il bersaglio o prima la tessera
  aperti() { const n = this.prossimo(); if (!n) return []; const k = this.att[0]?.o[C.k]; if (n === 'mossa' && (k === K.ASSAULT || k === K.BACKSTEP) && !this.fatti.has('bersaglio')) return ['mossa', 'bersaglio']; if (n === 'strada' && !this.fatti.has('bersaglio') && (k === K.ASSAULT || k === K.BACKSTEP)) return ['strada']; return [n]; }
  pronta() { const e = this.att[0]; if (!e) return null; const o = e.o; if (o[C.k] === K.READY && o[C.mask] && this.masch === null) { const v = new Set(); for (const q of this.att) for (let u = 0; u < 16; u++) if (q.o[C.mask] >> u & 1) v.add(u); this.masch = { chi: [...v], max: o[C.x], su: v.size <= o[C.x] ? new Set(v) : new Set(), rialza: 1 }; return null; } if (this.masch?.rialza && !this.masch.ok) return null; if (quanteReclute(o) && !this.rec) { const L = this.v.rec?.[tipoReclute(o) + ':' + o[C.sq]] || []; if (L.length) { this.rec = { max: quanteReclute(o), L, prese: [], k: tipoReclute(o) }; return null; } } if (this.rec && !this.rec.ok) return null; return this.mossa(); }
  mossa() { let e = this.att[0]; const m = { t: 'azione' }; if (this.masch) { const w = [...this.masch.su].reduce((a, u) => a | 1 << u, 0); if (this.masch.rialza) e = this.att.find(q => (w & ~q.o[C.mask]) === 0) || e; m.mask = w; } m.op = e.i; if (this.rec) m.rec = this.rec.prese.slice(); return m; }
  // Lead: chi viene insieme. Prima della tessera si toccano le pedine da lasciare
  compagni() { if (this.att[0]?.o[C.k] !== K.LEAD || !this.fatti.has('cella') || this.valori('entra').length > 1) return null; const base = this.att[0].o[C.mask]; if (!this.masch || this.masch.base !== base) { const v = []; for (let u = 0; u < 16; u++) if (base >> u & 1) v.push(u); this.masch = { chi: v, su: new Set(v), base }; } return this.masch; }
  commuta(u) { const m = this.masch; if (!m || !m.chi.includes(u)) return false; if (m.su.has(u)) m.su.delete(u); else if (!m.max || m.su.size < m.max) m.su.add(u); else return 'pieno'; return true; }
  confermaRialza() { this.masch.ok = 1; return this.pronta(); } confermaReclute() { this.rec.ok = 1; return this.pronta(); }

  // che cosa si puo' cliccare adesso. Rende gli aspetti aperti e i loro valori
  quadro() { const q = { aspetti: this.aperti(), tessere: new Map(), unita: new Map(), bordi: [], testi: [], carte: new Map(), abilita: [], k: this.att[0]?.o[C.k], o: this.att[0]?.o }; for (const n of q.aspetti) for (const f of this.valori(n)) { if (f.tipo === 'tessera' || f.v[0] === 'p') q.tessere.set(f.t, f); else if (f.tipo === 'unita') q.unita.set(f.l + '-' + f.u, f); else if (f.tipo === 'bordo') q.bordi.push(f); else if (f.tipo === 'carta') q.carte.set(f.k, f); else if (f.tipo === 'abilita') q.abilita.push(f); else if (f.tipo === 'testo') q.testi.push(f); }
    // fra piu' strade si puo' cliccare anche la tessera da cui passare
    if (q.aspetti.includes('strada')) for (const [t, f] of this.passaggi(this.valori('strada'))) q.tessere.set(t, f); return q; }
  passaDi(f) { return this.passate.every(t => f.via.slice(0, -1).includes(t)); }
  // fra piu' strade: le tessere da cui si puo' passare, ognuna con la strada migliore che ci passa (v: passa + tessera); e la tessera d'arrivo, quando non c'e' altro da dire: dritti, o dopo aver detto da dove
  passaggi(strade) { const v = strade.filter(f => this.passaDi(f)), m = new Map(), meglio = (f, c) => !c || f.ris < c.ris || f.ris === c.ris && (f.nuove < c.nuove || f.nuove === c.nuove && f.via.length < c.via.length), resto = f => f.via.slice(0, -1).filter(t => t !== f.via.at(-1) && (t !== f.da || !this.st.lati[this.l].mk[t]) && !this.passate.includes(t) && !v.every(g => g.via.slice(0, -1).includes(t))); let best = null; for (const f of v) { const r = resto(f); if (!r.length && meglio(f, best)) best = f; for (const t of r) if (meglio(f, m.get(t))) m.set(t, { ...f, v: 'passa' + t, t, passa: 1 }); } if (best) m.set(best.via.at(-1), { ...best, t: best.via.at(-1), vai: 1 }); return m; }
  // dove si potrebbe usare una casella, senza sceglierla
  anteprima(k, cella) { const s = [this.att, this.fatti, this.masch, this.rec]; this.inizia(k, cella); const q = this.quadro(); [this.att, this.fatti, this.masch, this.rec] = s; return q; }

  // ---- numeri sul bersaglio, con le mosse che restano
  colpo(f, da = this.att) { let best = null, vari = false; for (const e of da) { const g = e.F.find(q => q.n === f.n); if (!g || g.v !== f.v) continue; for (const h of e.h) { if (f.tipo === 'unita' ? h[0] !== f.l || (h[1] !== f.u && !(h[4] && e.o[C.tu] === f.u)) : false) continue; const p = prob(h[2], h[3], h[5]); if (best && Math.abs(best.p - p) > .0001) vari = true; if (!best || p > best.p) best = { tn: h[2], dadi: h[3], facce: h[5], p, guardia: h[4] ? h[1] : -1, n: e.h.length }; } } return best && { ...best, vari }; }
}
export const eTessera = k => TESSERA.has(k);
export { bit };
