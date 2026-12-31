// Il film: mostra uno alla volta i fatti decisi dal programma. Non decide niente. Si accelera e si salta.
import { el, $, attendi, memoria } from './dom.mjs';
import { C, K } from '../comune/partita.mjs';
import { frase, datiUnita, unita, carta } from '../comune/testi.mjs';
import { cartaHtml, stileFazione } from './carte.mjs';
import * as P from './pezzi.mjs';
const copia = x => structuredClone(x), VUOTA = t => [t, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0];
export class Film {
  constructor(tav) { this.t = tav; this.vel = memoria.leggi('velocita', 1); this.salta = false; this.att = null; }
  // pausa: piu' corta se si accelera o se la mossa e' mia (so gia' che cosa ho fatto), niente se si salta o se la scheda e' nascosta. intera: i risultati dei dadi si leggono con calma
  p(ms, intera) { return this.salta || document.hidden ? Promise.resolve() : attendi(ms / this.vel * (this.t.mossaMia && !intera ? .6 : 1)); }
  get W() { return this.t.W; }
  mappa() { this.t.mappa.mostra(this.W); }
  async mostra(ev) { if (!this.t.W) return; this.t.W = copia(this.t.W); for (let i = 0; i < ev.length; i++) { const z = this.finePesca(ev, i); if (z > i + 1 && ev.slice(i, z).some(e => e[1] !== ev[i][1])) { await Promise.all([0, 1].map(async l => { for (const e of ev.slice(i, z)) if (e[1] === l) await this['f_' + e[0]](e, this.t.W, ev); })); i = z - 1; continue; } await this.fatto(ev[i], ev); } }
  // a inizio round pescano insieme tutti e due: dove finisce la fila delle carte pescate
  finePesca(ev, i) { while (i < ev.length && (ev[i][0] === 'pesca' || ev[i][0] === 'mescola')) i++; return i; }
  async fatto(e, ev) { const f = this['f_' + e[0]]; this.t.x.st = this.t.W; const s = frase(this.t.x, e); this.t.segnaTurno(e, this.t.W); const dopo = e[0] === 'dadi' || e[0] === 'fate'; if (s && !dopo && !['turno', 'fineturno', 'pesca', 'mescola'].includes(e[0])) this.t.dire(s, e); this.frase = s; if (f) await f.call(this, e, this.t.W, ev); }
  // una carta che vola da un punto all'altro del tavolo
  vola(html, da, a, ms = 420, gira = false) { if (this.salta || document.hidden || !da || !a) return Promise.resolve(); const r = da.getBoundingClientRect(), s = a.getBoundingClientRect(); if (!r.width || !s.width) return Promise.resolve(); const w = Math.max(60, Math.min(r.width, 200)), n = el(`<div class="vola" style="width:${w}px;left:${r.left + r.width / 2 - w / 2}px;top:${r.top}px">${html}</div>`, document.body), dx = s.left + s.width / 2 - (r.left + r.width / 2), dy = s.top - r.top, k = Math.max(.18, Math.min(1.5, s.width / w)); return n.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px,${dy + (s.height - w * k * 1.4) / 2}px) scale(${k})${gira ? ' rotate(4deg)' : ''}`, opacity: 1, offset: .9 }, { transform: `translate(${dx}px,${dy + (s.height - w * k * 1.4) / 2}px) scale(${k})`, opacity: .1 }], { duration: ms / this.vel, easing: 'cubic-bezier(.3,.7,.3,1)' }).finished.catch(() => { }).then(() => n.remove()); }
  html(l, k) { return k === null || k < 0 ? `<div style="${stileFazione(this.t.x.f[l].sigla)}">${P.dorso(this.t.x.f[l].sigla)}</div>` : cartaHtml(this.t.x.f[l].sigla, k, this.t.nera(l, k)); }
  mano(l) { this.t.colonna(l); }
  togliMano(W, l, k) { const L = W.lati[l]; if (L.mano) L.mano[k]--; else { L.manoN--; if (L.coperte) L.coperte[k]--; } }

  async f_gioca(e, W) { const l = e[1], o = e.slice(2), k = o[C.k], c = o[C.card], pend = o[C.flags] >> 2 & 1, mio = l === this.t.io, da = this.t.elMano(l, c), a = $('.grande', this.t.col[l]); this.t.gioca(l, c, o); if (!pend) { this.togliMano(W, l, c); if (k !== K.HUNKER) W.lati[l].giocate[c]++; else W.lati[l].riserva[c]++; if (o[C.flags] & 1) W.lati[l].usato = 1; } this.t.suona('carta'); if (!mio && !pend) await this.vola(this.html(l, c), da, a, 360); this.mano(l); if (!mio && k !== K.HUNKER && !a.offsetParent && !this.salta) { await this.t.mostraGiocata(l, c, o); return; } if (k === K.HUNKER) { await this.vola(this.html(l, c), a, this.t.elPila(l, 'riserva'), 360); return; } if (!mio) await this.p(pend ? 420 : 560); }
  // finita la mossa la carta giocata lascia il riquadro grande: quella dell'altro torna fra le carte del suo turno
  dopo() { this.t.mappa.tiro(); this.t.ultima = [null, null]; }
  async f_annullata() { this.t.suona('annulla'); }
  async f_round(e, W) { W.round = e[1]; this.t.barra(); this.t.cartello(`Round ${e[1]}`, '', 800); }
  async f_primo(e, W) { W.init = e[1]; this.t.colonna(0); this.t.colonna(1); }
  async f_offerte(e, W) { const [, a, b, va, vb] = e, x = this.t.x, v = [[a, va], [b, vb]]; this.t.vassoio.chiudi(); const p = v[0][1] === v[1][1] ? -1 : v[1][1] > v[0][1] ? 1 : 0, n = el(`<div class="scoperte">${v.map(([k, i], l) => `<div class="sc-c${p === l ? ' vince' : ''}"><span>${x.nomi[l]}</span><div class="sc-g">${this.html(l, k)}</div><b class="num">${i < 0 ? '–' : i}</b></div>`).join('')}</div>`, this.t.campo); n.onclick = () => { this.salta = true; }; this.t.suona('scopri'); for (let l = 0; l < 2; l++) if (v[l][0] >= 0) { this.togliMano(W, l, v[l][0]); W.lati[l].offerta = v[l][0]; } this.mano(0); this.mano(1); this.scoperte = n; await this.p(1250); }
  async f_iniziativa(e, W) { W.init = e[1]; this.t.colonna(0); this.t.colonna(1); await this.p(e[2] ? 600 : 350); this.scoperte?.remove(); this.scoperte = null; }
  async f_fate(e, W) { if (!this.t.vassoio.h.querySelector('.fate-g')) { this.t.vassoio.fate([true, true], 's', [-1, -1], W); } await this.t.vassoio.lanciaFate(e[1], e[2], this); W.lati[e[1]].dado = e[2]; this.t.colonna(e[1]); }
  async f_turno(e, W) { W.att = e[1]; for (const L of W.lati) if (L === W.lati[e[1]]) L.usato = 0; this.t.vassoio.chiudi(); this.t.colonna(0); this.t.colonna(1); this.t.barra(); this.t.cartello(e[1] === this.t.io ? 'Tocca a te' : `Tocca a ${this.t.x.nomi[e[1]]}`, 'l' + e[1], 750); if (e[1] !== this.t.io) await this.p(450); }
  async f_fineturno(e, W) { const L = W.lati[e[1]]; for (let k = 0; k < L.giocate.length; k++) { L.scarti[k] += L.giocate[k]; L.giocate[k] = 0; } if (L.mano) for (let k = 0; k < L.mano.length; k++) { L.scarti[k] += L.mano[k]; L.mano[k] = 0; } this.t.ultima[e[1]] = null; this.mano(e[1]); }
  async f_fineround() { await this.p(150); }
  async f_passo(e, W) { const [, l, u, , a] = e; if (W.lati[l].u[u]) { W.lati[l].u[u][0] = a; W.lati[l].u[u][7] = -1; W.lati[l].u[u][12] = 0; } this.t.suona('passo'); this.mappa(); await this.p(400); }
  async f_entra(e, W) { const [, l, u, t] = e; W.lati[l].u[u] = VUOTA(t); this.t.suona('entra'); this.mappa(); await this.p(420); }
  async f_lascia(e, W) { W.lati[e[1]].u[e[2]] = 0; this.mappa(); await this.p(260); }
  async f_mina(e) { const [, l, u] = e; this.t.mappa.scrittaSu(l, u, 'Mina!', 'male'); this.t.suona('mina'); await this.p(500); }
  async f_minavia(e, W) { const [, l, a, b] = e; W.mine = W.mine.filter(m => !(m[2] === l && ((m[0] === a && m[1] === b) || (m[0] === b && m[1] === a)))); this.mappa(); }
  async f_overwatch(e) { const [, l, s, u] = e; this.t.mappa.elPed(l, s)?.classList.add('spara'); this.t.mappa.scrittaSu(1 - l, u, 'Overwatch!', 'male'); await this.p(500); this.t.mappa.elPed(l, s)?.classList.remove('spara'); }
  async f_attacco(e, W, ev) { this.att = e.slice(1, 6); const [, l, u, da, , tt] = e; const n = u >= 0 ? this.t.mappa.elPed(l, u) : null, b = ev.slice(ev.indexOf(e) + 1), f = b.findIndex(q => q[0] !== 'bersaglio'), v = (f < 0 ? b : b.slice(0, f)).filter(q => q[0] === 'bersaglio'); this.t.mappa.tiro(u >= 0 ? [l, u] : da, v.length === 1 && v[0][2] < 20 ? [v[0][1], v[0][2]] : tt); n?.classList.add('spara'); await this.p(320); n?.classList.remove('spara'); }
  async f_dadi(e, W) { const j = e[3], u = e[4]; const n = j >= 0 ? this.t.mappa.elPed(j, u) : null; n?.classList.add('mira'); await this.t.vassoio.lancia(e, W, this); n?.classList.remove('mira'); if (e[6] && n) { n.classList.add('colpita'); setTimeout(() => n.classList.remove('colpita'), 450); } else if (n) this.t.mappa.scrittaSu(j, u, 'Mancato', 'tenue'); this.t.vassoio.chiudi(); this.t.mappa.tiro(); }
  async f_persa(e, W) { const [, l, u, k, z, torna] = e, L = W.lati[l]; this.t.mappa.scrittaSu(l, u, torna ? '−1 carta, torna in riserva' : '−1 carta', 'male'); this.t.suona('persa'); const da = z === 0 ? this.t.elMano(l, k) : this.t.elPila(l, z === 1 ? 'scarti' : 'mazzo'); if (z === 0) this.togliMano(W, l, k); else if (z === 1) L.scarti[k]--; else if (z === 2) { if (L.mazzo) L.mazzo[k]--; else { L.mazzoN--; if (L.coperte) L.coperte[k]--; } } else L.offerta = -1; if (torna) L.riserva[k]++; else L.fuori[k]++; await this.vola(this.html(l, k), da, this.t.elPila(l, torna ? 'riserva' : 'fuori'), 520, true); this.mano(l); }
  async f_assorbe(e) { this.t.mappa.scrittaSu(e[1], e[2], 'Fighting Juice', 'bene'); await this.p(500); }
  async f_rotta(e, W) { const q = W.lati[e[1]].u[e[2]]; if (q) q[2] = 1; this.t.mappa.scrittaSu(e[1], e[2], 'In rotta!', 'male'); this.t.suona('rotta'); this.mappa(); await this.p(600); }
  async f_caduta(e, W) { const q = W.lati[e[1]].u[e[2]]; if (q) q[2] = 1; this.t.mappa.scrittaSu(e[1], e[2], 'Fallen', 'male'); this.mappa(); await this.p(600); }
  async f_ritorno(e) { this.t.mappa.scrittaSu(e[1], e[2], 'Lascia la mappa', 'male'); await this.p(500); }
  async f_eliminata(e) { this.t.mappa.scrittaSu(e[1], e[2], 'Eliminata', 'male'); await this.p(600); }
  async f_eroe(e) { this.t.mappa.scrittaSu(e[1], e[2], 'Cade', 'male'); await this.p(500); }
  async f_soppressa(e, W) { const q = W.lati[e[1]].u[e[2]]; if (q) q[1] = 1, q[7] = -1; this.t.mappa.elPed(e[1], e[2])?.classList.add('gira'); this.t.suona('gira'); await this.p(140); this.mappa(); this.t.mappa.scrittaSu(e[1], e[2], 'Soppressa', 'male'); await this.p(420); this.t.mappa.elPed(e[1], e[2])?.classList.remove('gira'); }
  async f_rialza(e, W) { const q = W.lati[e[1]].u[e[2]]; if (q) q[1] = q[2] = 0; this.t.mappa.elPed(e[1], e[2])?.classList.add('gira'); this.t.suona('gira'); await this.p(140); this.mappa(); this.t.mappa.scrittaSu(e[1], e[2], 'Rialzata', 'bene'); await this.p(360); this.t.mappa.elPed(e[1], e[2])?.classList.remove('gira'); }
  async f_fuorirotta(e, W) { const q = W.lati[e[1]].u[e[2]]; if (q) q[2] = 0; this.mappa(); this.t.mappa.scrittaSu(e[1], e[2], 'Di nuovo in gioco', 'bene'); await this.p(420); }
  async f_spostata(e, W) { const [, l, u, , b] = e, q = W.lati[l].u[u]; if (q) q[0] = b, q[7] = -1, q[12] = 0; this.t.suona('passo'); this.mappa(); await this.p(480); }
  async f_indietro(e, W) { const q = W.lati[e[1]].u[e[2]]; if (q) q[0] = e[4]; this.mappa(); await this.p(400); }
  async f_esplora(e, W) { if (!W.lati[e[1]].mk[e[2]]) W.lati[e[1]].mk[e[2]] = 1; this.t.suona('segnalino'); this.mappa(); await this.p(180); }
  async f_controllo(e, W) { const [, l, t, c] = e; if (c === 2) W.lati[1 - l].mk[t] = 1; else { W.lati[l].mk[t] = 2; if (W.lati[1 - l].mk[t] === 2) W.lati[1 - l].mk[t] = 1; } this.t.suona('controllo'); this.mappa(); const n = this.t.x.sc.t[t].pt; this.t.mappa.scrittaIn(t, n ? `Controllata: ${n} ${n === 1 ? 'punto' : 'punti'}` : 'Controllata', 'bene'); this.t.contaPunti(W); await this.p(620); }
  async f_fog(e, W) { const l = e[1], L = W.lati[l], g = this.t.x.f[l].carte.findIndex(c => c.cat === 8); if (g >= 0 && L.riserva[g] > 0) { L.riserva[g]--; L.scarti[g]++; } this.vola(this.html(l, g), this.t.elPila(l, 'riserva'), this.t.elPila(l, 'scarti'), 420); await this.p(180); this.t.pile(l); }
  async f_chiuso(e, W) { W.lati[e[1]].portali &= ~(1 << e[2]); this.mappa(); this.t.mappa.scrittaIn(e[2], 'Portal chiuso', 'male'); await this.p(450); }
  async f_pesca(e, W) { const [, l, k] = e, L = W.lati[l]; if (L.mano) { if (k >= 0) { L.mazzo[k] = Math.max(0, L.mazzo[k] - 1); L.mano[k]++; } } else { L.manoN++; L.mazzoN = Math.max(0, L.mazzoN - 1); } this.t.suona('pesca'); this.mano(l); const n = this.t.elMano(l, k, true); if (n) { n.style.visibility = 'hidden'; this.vola(this.html(l, L.mano ? k : -1), this.t.elPila(l, 'mazzo'), n, 300).then(() => { n.style.visibility = ''; }); } await this.p(l === this.t.io ? 130 : 90); if (n && this.salta) n.style.visibility = ''; }
  async f_mescola(e, W) { const L = W.lati[e[1]]; if (L.mazzo) L.mazzo = L.mazzo.map((n, k) => n + L.scarti[k]); else { const s = L.scarti.reduce((a, b) => a + b, 0); L.mazzoN += s; if (L.coperte) L.coperte = L.coperte.map((n, k) => n + L.scarti[k]); } L.scarti = L.scarti.map(() => 0); this.t.suona('mescola'); this.t.pile(e[1]); await this.p(260); }
  async f_recluta(e, W) { const [, l, k, inMano] = e, L = W.lati[l]; if (L.riserva[k] > 0) L.riserva[k]--; else if (L.fuori[k] > 0) L.fuori[k]--; if (inMano) { if (L.mano) L.mano[k]++; else { L.manoN++; if (L.coperte) L.coperte[k]++; } } else L.scarti[k]++; this.t.suona('carta'); const h = this.html(l, k); if (inMano) this.mano(l); await this.vola(h, this.t.elPila(l, 'riserva'), inMano ? this.t.elMano(l, k, true) : this.t.elPila(l, 'scarti'), 420); this.t.pile(l); }
  async f_punti(e, W) { this.t.mappa.scrittaIn(e[2], '+' + e[3], 'bene'); this.t.suona('punto'); void W; await this.p(500); }
  async f_ascesa(e) { this.t.mappa.scrittaSu(e[1], e[2], 'Ascende!', 'bene'); this.t.suona('ascesa'); await this.p(900); }
  async f_evacua(e) { this.t.mappa.scrittaIn(this.t.x.sc.pad >= 0 ? this.t.x.sc.pad : 0, 'Una carta in salvo', 'bene'); void e; await this.p(700); }
  async f_strike(e) { this.t.mappa.scrittaSu(0, e[4] >= 0 ? e[4] : e[2], 'Colpo in arrivo', 'male'); await this.p(500); }
  async f_morale() { await this.p(300); }
  async f_fine(e) { this.t.suona(e[1] === this.t.io ? 'vittoria' : 'fine'); await this.p(500); }
}
void datiUnita; void unita; void carta;
