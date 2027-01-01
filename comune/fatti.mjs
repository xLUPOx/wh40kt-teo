// Che cosa e' appena successo, in una riga che resta sullo schermo: l'ultimo tiro, il turno dell'altro, il round finito.
// Prende i fatti uno per uno, come il film e la cronaca. Non decide niente e non sa niente che chi guarda non abbia visto.
import { C, K } from './partita.mjs';
import { unita, tessera, nomeMossa, carta, elenco, quante, reliquie } from './testi.mjs';
const DANNI = new Set(['persa', 'assorbe', 'soppressa', 'rotta', 'caduta', 'eliminata', 'eroe', 'ritorno', 'pedina']), SEGUITO = new Set([...DANNI, 'controllo', 'passo', 'entra', 'spostata']);
// dal piu' grave: chi va in rotta ha anche perso una carta, ma si dice solo il peggio
const PESO = { assorbe: 1, soppressa: 2, persa: 3, rotta: 4, caduta: 4, eroe: 5, ritorno: 5, pedina: 5, eliminata: 6 };

const MISTE = new Set([K.ASSAULT, K.BACKSTEP, K.REPO]);
// che cosa succede a chi e' colpito: a uno, a tanti
const EFFETTO = { persa: ['perde una carta', 'perdono una carta'], soppressa: ['è soppressa', 'sono soppresse'], rotta: ['va in rotta', 'vanno in rotta'], caduta: ['cade sul posto', 'cadono sul posto'], eliminata: ['è eliminata', 'sono eliminate'], eroe: ['cade', 'cadono'], ritorno: ['lascia la mappa', 'lasciano la mappa'], pedina: ['perde una pedina', 'perdono una pedina'], assorbe: ['non perde carte (Fighting Juice)', 'non perdono carte (Fighting Juice)'], chiuso: ['si chiude', 'si chiudono'], niente: ['non subisce niente', 'non subiscono niente'] };
export class Fatti {
  constructor(x) { this.x = x; this.azzera(); }
  azzera() { this.turni = [[], []]; this.mossa = null; this.tiro = null; this.chi = -1; this.inizio = null; this.round = null; }
  // un fatto, col numero del passo a cui appartiene
  prendi(e, n = 0) {
    const q = e[0]; if (q === 'turno') { this.chi = e[1]; this.turni[e[1]] = []; this.mossa = null; this.tiro = null; return; }
    if (q === 'offerte') { this.inizio = { n, v: [e[3], e[4]], chi: -1 }; return; } if (q === 'iniziativa') { if (this.inizio) Object.assign(this.inizio, { chi: e[1], pari: !!e[3] }); return; }
    if (q === 'gioca') { this.mossa = { n, l: e[1], o: e.slice(2), tiri: [], poi: [] }; this.turni[e[1]].push(this.mossa); this.tiro = null; return; } if (!this.mossa) return;
    if (q === 'dadi') { this.tiro = { n, e, m: this.mossa, poi: [] }; this.mossa.tiri.push(this.tiro); } else if (SEGUITO.has(q) && !(q === 'pedina' && e[3])) { this.mossa.poi.push([n, e]); if (this.tiro && DANNI.has(q)) this.tiro.poi.push(e); } }
  // le mosse annullate: dal passo a in poi
  togli(a) { this.turni = this.turni.map(t => t.filter(m => m.n < a)); for (const m of this.turni.flat()) m.poi = m.poi.filter(p => p[0] < a); this.mossa = this.chi >= 0 ? this.turni[this.chi].at(-1) || null : null; this.tiro = this.mossa?.tiri.at(-1) || null; }

  // ---- parole
  chiSubisce(e) { const [, , cosa, l, u, , , , , ctx] = e; return l >= 0 ? [l, u] : cosa === 'mina' ? [ctx[0], ctx[1]] : cosa === 'overwatch' ? [1 - ctx[0], ctx[2]] : [0, ctx[1]]; }
  numeri(e) { return `serviva ${e[5]}, ${e[7].length === 1 ? 'esce' : 'escono'} ${elenco(e[7].map(String))}`; }
  // il danno piu' grave di un tiro, per ogni unita' colpita
  danni(poi) { const m = new Map(); for (const e of poi) { const id = e[1] + '-' + e[2], v = m.get(id); if (!v || PESO[e[0]] > PESO[v[0]]) m.set(id, e); } return [...m.values()]; }
  effetto(e, l, u) { const chi = e[1] === l && e[2] === u ? '' : unita(this.x, e[1], e[2]) + ' '; return chi + EFFETTO[e[0]][0]; }
  // Bodyguards: chi e' stato scelto come bersaglio, se il colpo se lo prende un altro. -1: nessuno
  protetto(l, u, m = this.mossa) { if (!m || m.tiri.length > 1 || l !== 1 - m.l || u >= 20) return -1; const o = m.o, k = MISTE.has(o[C.k]) ? o[C.k2] : o[C.k], a = o[C.tu]; return (k >= K.ATTACK && k <= K.PIERCE || k === K.SUPPRESS) && a >= 0 && a < 20 && a !== u ? a : -1; }
  // l'ultimo tiro: "Wraiths: serviva 10, escono 3 e 7. Mancato."
  tiroDetto(t = this.tiro) { if (!t) return ''; const v = t.m.tiri; if (v.length > 1) { const giu = v.filter(q => q.e[6]), per = new Map(); for (const q of giu) { const [l, u] = this.chiSubisce(q.e), d = this.danni(q.poi)[0], k = u >= 20 ? 'chiuso' : d?.[0] || 'niente'; per.set(k, [...(per.get(k) || []), d ? unita(this.x, d[1], d[2]) : unita(this.x, l, u)]); } return `${v.length} tiri, ${giu.length ? `${giu.length} a segno: ${elenco([...per].map(([k, n]) => elenco(n) + ' ' + EFFETTO[k][n.length > 1 ? 1 : 0]))}.` : 'nessuno a segno.'}`; } const [l, u] = this.chiSubisce(t.e), d = this.danni(t.poi); const s = this.protetto(l, u, t.m), n = unita(this.x, l, u) + (s >= 0 ? ` fa da scudo a ${unita(this.x, l, s)}` : ''); return `${n[0].toUpperCase() + n.slice(1)}: ${this.numeri(t.e)}. ${!t.e[6] ? 'Mancato.' : (t.e[5] > Math.max(...t.e[7]) ? `Il ${Math.max(...t.e[7])} colpisce sempre` : 'Colpito') + (u >= 20 ? ': si chiude' : d.length ? ': ' + elenco(d.map(e => this.effetto(e, l, u))) : ', ma senza effetto') + '.'}`; }
  // perche' un'unita' perde una carta: "Colpita da Lychguard, Melee Attack 3: serviva 5, esce 9."
  perche() { const t = this.tiro; if (!t?.e[6]) return ''; const e = t.e, c = e[9], o = t.m.o; return `Colpita ${e[2] === 'mina' ? 'da una mina' : e[2] === 'overwatch' ? `da ${unita(this.x, c[0], c[1])} in Overwatch` : e[2] === 'strike' ? 'dall’alto' : `da ${o[C.u] >= 0 && o[C.u] < 20 ? unita(this.x, t.m.l, o[C.u]) : carta(this.x, t.m.l, o[C.card])}, ${nomeMossa(this.x, t.m.l, o)}`}: ${this.numeri(e)}.`; }
  // che cosa ha combinato l nel suo turno, dalla parte dell'altro: carte tolte, unita' fermate, obiettivi presi
  // tu: parla a chi ha subito. mosse: dice anche dove sono andate le sue pedine
  turnoDetto(l, { tu = false, mosse = false } = {}) { const M = this.turni[l], x = this.x, tolte = new Map(), sup = new Set(), rot = new Set(), morte = new Set(), via = new Set(), prese = new Set(), dove = new Map(); let tiri = 0, mano = 0;
    for (const m of M) { tiri += m.tiri.length; for (const [, e] of m.poi) { if (e[0] === 'controllo') { if (e[1] === l && e[3] !== 2) prese.add(e[2]); continue; } if (e[1] === l && (e[0] === 'passo' || e[0] === 'entra')) { dove.set(e[2], e[0] === 'passo' ? e[4] : e[3]); continue; } if (e[1] === l || !DANNI.has(e[0])) continue; const u = e[2]; if (e[0] === 'persa') { tolte.set(u, (tolte.get(u) || 0) + 1); mano += e[4] === 0; } else if (e[0] === 'soppressa') sup.add(u); else if (e[0] === 'rotta' || e[0] === 'caduta') rot.add(u); else if (e[0] === 'ritorno' || e[0] === 'pedina') via.add(u); else if (e[0] === 'eliminata' || e[0] === 'eroe') morte.add(u); } }
    const U = v => elenco([...v].map(u => unita(x, 1 - l, u))), p = []; for (const u of [...rot, ...morte, ...via]) tolte.delete(u), sup.delete(u); if (tolte.size) p.push('tolto ' + elenco([...tolte].map(([u, n], i) => `${i ? n : quante(n, 'carta', 'carte')} a ${unita(x, 1 - l, u)}${sup.delete(u) ? ' (ora soppressa)' : ''}`))); if (sup.size) p.push('soppresso ' + U(sup)); if (rot.size) p.push('mandato in rotta ' + U(rot)); if (morte.size) p.push('eliminato ' + U(morte)); if (via.size) p.push('tolto dalla mappa ' + U(via)); const ob = [...prese].filter(t => x.sc.t[t].pt); if (ob.length) p.push('preso ' + elenco(ob.map(t => `${tessera(x, t)} (${quante(x.sc.t[t].pt, ...(reliquie(x) ? ['reliquia', 'reliquie'] : ['punto', 'punti']))})`)));
    if (mosse && dove.size && (dove.size < 4 || !p.length)) { const per = new Map(); for (const [u, t] of [...dove].slice(-4)) per.set(t, [...(per.get(t) || []), unita(x, l, u)]); p.push('mosso ' + elenco([...per].map(([t, u]) => `${elenco(u)} in ${tessera(x, t)}`))); }
    const dopo = tu && mano ? ` Hai perso ${quante(mano, 'carta', 'carte')} dalla mano.` : ''; return p.length ? `${x.nomi[l]} ha ${elenco(p)}.${dopo}`.replace(/ a (?=A)/g, ' ad ').replace(/ e (?=e)/g, ' ed ') : tiri ? `${x.nomi[l]} ha tirato ${tiri === 1 ? 'una volta' : tiri + ' volte'} senza colpire.` : ''; }
  // chi comincia e perche'
  inizioDetto(io) { const q = this.inizio; if (!q || q.chi < 0) return ''; const a = q.v[q.chi], b = q.v[1 - q.chi], N = this.x.nomi; return `${q.chi === io ? 'Cominci tu' : `Comincia ${N[q.chi]}`}: ${q.pari ? `offerte pari, ${a} e ${b}, e l’iniziativa resta dov’è` : `${Math.max(0, a)} contro ${Math.max(0, b)}`}.`; }
  // sotto una carta giocata: dove e' andata, o com'e' finito il tiro
  breve(m) { if (!m) return ''; const x = this.x, l = m.l, k = m.o[C.k], v = m.tiri; if (v.length) { const si = v.filter(t => t.e[6]); if (!si.length) return 'mancato'; const d = this.danni(m.poi.map(p => p[1]).filter(e => DANNI.has(e[0]) && e[1] !== l)); if (v.length > 1) return `${si.length} a segno su ${v.length}`; const n = m.poi.filter(p => p[1][0] === 'persa' && p[1][1] !== l).length; return d.some(e => ['rotta', 'caduta'].includes(e[0])) ? 'in rotta' : d.some(e => ['eliminata', 'eroe'].includes(e[0])) ? 'eliminata' : d.some(e => ['ritorno', 'pedina'].includes(e[0])) ? 'fuori mappa' : n ? `−${quante(n, 'carta', 'carte')}` : d.some(e => e[0] === 'soppressa') ? 'soppressa' : 'colpito'; } if (k === K.CONTROL) { const c = m.poi.find(p => p[1][0] === 'controllo'); return c ? 'prende ' + tessera(x, c[1][2]) : ''; } const p = m.poi.filter(q => (q[1][0] === 'passo' || q[1][0] === 'entra') && q[1][1] === l).at(-1)?.[1]; return p ? 'in ' + tessera(x, p[0] === 'passo' ? p[4] : p[3]) : ''; }
}
