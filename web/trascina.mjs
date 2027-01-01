// Trascinare la pedina lungo la strada che si vuole: si prende quella che si muove con l'azione scelta, si passa sulle tessere in ordine, si lascia dove deve arrivare.
// E' solo un altro modo di dire la tessera d'arrivo e la strada: i click restano, e che la strada vada bene lo decide il programma, non questa pagina.
import { C, K } from '../comune/partita.mjs'; import { vicine, datiUnita } from '../comune/testi.mjs'; import { movimento, LIBERO } from '../comune/perche.mjs'; import { nebbia } from './scelta.mjs';
const A_PIEDI = new Set([K.MOVE, K.STALK, K.SCOUT, K.EXPLORE, K.LEAD, K.CUT, K.GUIDE, K.JUMP]), chiVa = o => [K.GUIDE, K.TELEPORT].includes(o[C.k]) ? o[C.tu] : o[C.u];
const viaDi = e => e.F.find(f => f.n === 'strada')?.via || e.F.find(f => f.n === 'mossa')?.via || [];
// i pericoli che chi muove vede sulla mappa: mine del nemico sui bordi che attraversa, tessere sotto Overwatch in cui entra
export const pericoli = (st, l, da, via) => via.reduce((n, t, i) => { const a = i ? via[i - 1] : da; return n + st.mine.filter(m => m[2] !== l && (m[0] === a && m[1] === t || m[1] === a && m[0] === t)).length + st.lati[1 - l].u.filter(u => u && !u[2] && u[7] === t).length; }, 0);

// la strada dopo che il puntatore e' entrato nella tessera t. R: da dove parte, quanti passi, dove puo' entrare, le strade che il motore propone. Rende null se fin li' non ci arriva
export function allunga(R, via, t) { if (t === R.da) return []; const gia = via.indexOf(t); if (gia >= 0) return via.slice(0, gia + 1); const ult = via.at(-1) ?? R.da; if (R.aPiedi && via.length < R.passi && R.vicine(ult, t) && R.entra(t)) return [...via, t];
  const insieme = v => { let z = 0; while (z < v.length && v[z] === via[z]) z++; return z; }; return R.strade.filter(v => v.at(-1) === t).sort((a, b) => insieme(b) - insieme(a) || a.length - b.length)[0] || null; }

export class Trascina {
  constructor(t) { this.t = t; this.ora = null; this.tiene = false; }
  // quale pedina sta sotto il puntatore, se adesso si puo' prendere
  afferra(e) { const t = this.t, v = t.v, p = e.target.closest?.('.pez.ped'); if (!p || !p.dataset.id || !v || t.occupato || t.mandata || t.rivedi || t.io === 's') return null; const [l, u] = p.dataset.id.slice(1).split('-').map(Number), q = v.st?.lati[l]?.u[u]; if (l !== t.io || !(q?.[0] >= 0)) return null;
    if (v.dom) return v.dom.tipo === 'gruppo' && v.dom.chi === l && t.gruppoOp?.some(z => z.u === u) ? { l, u, da: q[0], gruppo: 1 } : null; const s = t.sc, m = t.mostraQ; if (!s?.inCorso || !m) return null;
    if (m.aspetti[0] === 'chi' && m.unita.has(l + '-' + u) && s.att.some(e => chiVa(e.o) === u && viaDi(e).length)) return { l, u, da: q[0], prima: 'u' + l + '-' + u }; return m.aspetti.includes('mossa') && m.o && chiVa(m.o) === u && s.valori('mossa').some(f => f.da === q[0]) ? { l, u, da: q[0] } : null; }
  // comincia dopo i primi pixel: da qui in poi la mappa non si sposta col dito
  parti(P) { const t = this.t, x = t.x; this.tiene = true; if (P.prima && !t.scegli(P.prima)) return this.tiene = false; const st = t.v.st, L = st.lati[P.l]; let k, passi, strade, aPiedi = true; if (P.gruppo) { k = K.MOVE; passi = t.v.dom.b; strade = t.gruppoOp.filter(z => z.u === P.u).map(z => z.p.slice(0, z.n)); aPiedi = t.v.dom.op.includes(-1); } else { const m = t.mostraQ; if (!m?.aspetti.includes('mossa') || !m.o) return this.tiene = false; [k, passi] = movimento(x, st, P.l, m.o); strade = t.sc.att.map(viaDi).filter(v => v.length); aPiedi = A_PIEDI.has(k); }
    const vola = k === K.JUMP || !!datiUnita(x, P.l, P.u, st).vola; this.ora = { ...P, k, via: [], qui: P.da, no: -1, R: { da: P.da, passi, aPiedi, strade, vicine: (a, b) => vicine(x, a, b), entra: q => x.sc.t[q].x ? vola : LIBERO.has(k) || L.mk[q] > 0 } }; clearTimeout(t.ritNota); t.nascondiNota(); t.mappa.solleva(P.l, P.u); t.tav.classList.add('tira'); return true; }
  muovi(x, y, dito) { const T = this.ora, t = this.t; if (!T) return; t.mappa.segui(x, y, dito); const q = t.mappa.tesseraA(x, y); if (q === T.qui) return; T.qui = q; if (q >= 0) { const v = allunga(T.R, T.via, q); T.no = v ? -1 : q; if (v) T.via = v; } this.disegna(); }
  disegna() { const T = this.ora, t = this.t, st = t.v.st, fine = T.via.at(-1), ris = pericoli(st, T.l, T.da, T.via), note = new Map(); if (fine !== undefined) { const nuove = T.k === K.SCOUT || T.k === K.EXPLORE ? new Set(T.via.filter(q => !st.lati[T.l].mk[q] && !t.x.sc.t[q].x)).size : -1; note.set(fine, { testo: ris ? 'Pericolo' : nuove >= 0 ? nebbia(nuove) : 'Qui', sotto: ris && nuove >= 0 ? nebbia(nuove) : '', cl: ris ? 'per' : 'via' }); }
    if (T.gruppo) t.mappa.evidenzia({ tessere: new Map(T.R.strade.map(v => [v.at(-1), { testo: '' }])), unita: new Map([[T.l + '-' + T.u, { scelta: 1 }]]), note }); else t.accendi(t.mostraQ, false, note); t.mappa.strada(T.da, T.via, ris); t.mappa.elPed(T.l, T.u)?.classList.add('andata'); }
  // lasciata: su una tessera buona e' la mossa, altrove non succede niente e si dice perche'
  lascia(si, x, y) { const T = this.ora, t = this.t; this.tiene = false; if (!T) return; if (x !== undefined) t.premuto = [x, y]; this.ora = null; t.mappa.posaGiu(); t.tav.classList.remove('tira'); t.mappa.strada(); t.mappa.elPed(T.l, T.u)?.classList.remove('andata'); const fine = T.via.at(-1), rifai = () => T.gruppo ? t.domanda() : t.accendi(t.mostraQ, false);
    if (!si || T.qui < 0 || T.qui === T.da || fine === undefined || T.no >= 0) { rifai(); if (si && T.no >= 0) T.gruppo ? t.avviso('Lì quella pedina non ci arriva.') : t.spiegaNo(-1, -1, T.no); return; }
    if (T.gruppo) { const c = t.gruppoOp.find(z => z.u === T.u && z.p.slice(0, z.n).join() === T.via.join()); t.gruppo = null; return t.invia({ t: 'risposta', v: c ? c.q : T.u << 18 | T.via.length << 15 | T.via[0] << 10 | (T.via[1] ?? 0) << 5 | (T.via[2] ?? 0) }); }
    const f = t.mostraQ.tessere.get(fine); if (!f) { rifai(); return t.spiegaNo(-1, -1, fine); } t.sc.mia = T.via; t.scegli(f.v); }
}
