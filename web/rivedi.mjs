// Rivedere una partita finita: lo stesso tavolo, con le due mani scoperte e i comandi per andare avanti e indietro una mossa alla volta.
import { el, $, $$, esc, ICONE, memoria, attendi } from './dom.mjs';
import { stileFazione } from './carte.mjs';
import { Tavolo } from './tavolo.mjs';
import { controlla, mosse, vista, messaggi, storia, esitoFinale } from '../comune/rivedi.mjs';
const PRES = { posti: [1, 1], spettatori: [] }, VEL = [1, 2, 4];

export class Rivedi {
  // arch: il file della partita. o: { dati, scenari, percorso, fuoriTavolo, esci }. da: la mossa da cui partire
  constructor(radice, arch, o, da = 0) {
    Object.assign(this, o); this.arch = controlla(arch, o.dati); const { x, M } = mosse(this.arch, o.dati), a = this.arch, c = a.conf; this.x = x; this.M = M; this.p = -1; this.va = false; this.verso = null;
    this.info = { id: c.id, ruolo: 's', ospite: 0, versione: c.versione, sala: { n: c.n, posti: c.posti }, conf: c, chiavi: {}, creata: a.creata, iniziata: a.iniziata, finita: a.finita, spett: [] };
    this.tav = new Tavolo(radice, { dati: o.dati, scenari: o.scenari, info: this.info, percorso: o.percorso, manda: () => 0, fuoriTavolo: o.fuoriTavolo, rivedi: this }); this.tav.presenze(PRES); this.v = VEL.includes(memoria.leggi('velRivedi', 1)) ? memoria.leggi('velRivedi', 1) : 1; this.passo(); this.barra(); this.tasti = e => this.tasto(e); addEventListener('keydown', this.tasti); this.salta(Math.max(0, Math.min(da, M.length - 1))); }
  chiudi() { this.chiuso = true; this.va = false; removeEventListener('keydown', this.tasti); this.tav.chiudi(); }
  passo() { this.tav.film.vel = this.v * Math.max(1, memoria.leggi('velocita', 1)); }

  // ---- la barra: indietro, fai scorrere, avanti, e la striscia con tutta la partita. Sopra le mosse del Player 1, sotto quelle del Player 2
  barra() {
    const M = this.M, n = M.length, F = [0, 1].map(l => /--f:([^;]+)/.exec(stileFazione(this.x.f[l].sigla))[1]), bt = (k, t, ic, cl = '') => `<button type="button" class="b ${cl}" data-riv="${k}" title="${t}" aria-label="${t}">${ic}</button>`; let r = 0;
    const giri = M.flatMap((m, i) => m.round > r && m.che !== 'inizio' ? (r = m.round, [[i, r]]) : []), ogni = Math.ceil(giri.length / 16);
    this.h = el(`<div class="riv foglio" role="group" aria-label="Rivedi la partita"><div class="riv-b">${bt('inizio', 'Dall’inizio (Home)', ICONE.inizio, 'piatto')}${bt('dietro', 'Mossa prima (freccia sinistra)', ICONE.dietro)}${bt('gioca', 'Fai scorrere (Spazio)', ICONE.scorri, 'primo')}${bt('avanti', 'Mossa dopo (freccia destra)', ICONE.passo)}${bt('fine', 'Alla fine (Fine)', ICONE.fondo, 'piatto')}</div><div class="riv-t"><div class="riv-l" style="--a:${F[0]};--z:${F[1]}">${M.map(m => `<i class="${m.lato < 0 ? 'o' : 'l' + m.lato}${m.fine ? ' f' : ''}"></i>`).join('')}</div><input type="range" min="0" max="${n - 1}" step="1" value="0" aria-label="Mossa"><div class="riv-r" aria-hidden="true">${giri.map(([i, k], z) => `<b style="left:${i / n * 100}%">${z % ogni ? '' : k}</b>`).join('')}</div></div><div class="riv-d"><b></b><span></span></div><button type="button" class="b piatto riv-v" data-riv="vel" title="Velocità"></button></div>`, this.tav.campo);
    this.cur = $('input', this.h); this.h.addEventListener('click', e => { const b = e.target.closest('[data-riv]'); if (b) this.fa(b.dataset.riv); }); this.cur.addEventListener('input', () => this.verso_(+this.cur.value)); $('.riv-v', this.h).textContent = this.v + '×'; }
  segna() { const m = this.M[this.p], n = this.M.length; if (!m) return; if (+this.cur.value !== this.p && !this.trascina) this.cur.value = this.p; this.cur.setAttribute('aria-valuetext', `Round ${m.round}, mossa ${this.p + 1} di ${n}: ${m.titolo}`); this.h.style.setProperty('--p', (this.p + .5) / n); $('.riv-d b', this.h).textContent = 'Round ' + Math.max(1, m.st.round); $('.riv-d span', this.h).textContent = `mossa ${this.p + 1} di ${n}`; $('[data-riv=dietro]', this.h).disabled = $('[data-riv=inizio]', this.h).disabled = !this.p; $('[data-riv=avanti]', this.h).disabled = $('[data-riv=fine]', this.h).disabled = this.p >= n - 1; const g = $('[data-riv=gioca]', this.h); g.innerHTML = this.va ? ICONE.pausa : this.p >= n - 1 ? ICONE.dacapo : ICONE.scorri; g.title = this.va ? 'Ferma (Spazio)' : this.p >= n - 1 ? 'Da capo (Spazio)' : 'Fai scorrere (Spazio)'; g.setAttribute('aria-label', g.title); this.suSegna?.(this.p); }
  // quello che si legge in alto: la mossa, e com'e' finita
  testo() { const m = this.M[this.p], ultima = this.p === this.M.length - 1; if (!m) return ['', '']; if (ultima && this.arch.finita) return [m.st.vince < 0 ? 'Nessun vincitore.' : `Vince ${this.x.nomi[m.st.vince]}.`.replace('Il bot', 'il bot'), esitoFinale(this.x, m.st)]; return [/[.!]$/.test(m.titolo) ? m.titolo : m.titolo + '.', m.esito || (this.p ? '' : 'Le due mani sono scoperte: la partita è finita.')]; }

  // ---- muoversi
  tasto(e) { if (e.target.matches?.('input:not([type=range]),textarea,select') || $('.pannello,.docs,.dialogo,.velo')) return; const k = { ArrowRight: 'avanti', ArrowLeft: 'dietro', ' ': 'gioca', Home: 'inizio', End: 'fine' }[e.key]; if (!k) return; e.preventDefault(); this.fa(k); }
  fa(k) { const n = this.M.length - 1; switch (k) { case 'gioca': return this.va ? this.ferma() : this.gioca(); case 'avanti': this.ferma(); return this.p < n && this.avanti(); case 'dietro': return this.verso_(Math.max(0, (this.verso ?? this.p) - 1)); case 'inizio': return this.verso_(0); case 'fine': return this.verso_(n); case 'vel': this.v = VEL[(VEL.indexOf(this.v) + 1) % VEL.length]; memoria.scrivi('velRivedi', this.v); this.passo(); $('.riv-v', this.h).textContent = this.v + '×'; } }
  ferma() { if (this.va) { this.va = false; this.segna(); } }
  async libero() { while (this.tav.occupato && !this.chiuso) { this.tav.film.salta = true; await attendi(16); } }
  // alla mossa p senza film. Trascinando la striscia ne arrivano tante: conta l'ultima
  async verso_(p) { this.ferma(); const gia = this.verso !== null; this.verso = p; if (gia) return; while (this.verso !== null && !this.chiuso) { const q = this.verso; await this.libero(); if (this.chiuso) return; this.mostra(q); if (this.verso === q) this.verso = null; await attendi(0); } }
  salta(p) { this.mostra(p); }
  mostra(p) { const t = this.tav; this.p = p; this.resta = 0; t.grande = [null, null]; t.ultima = [null, null]; t.nascondiNota(); t.chiudiVelo(); $$('.cartello,.scoperte,.mostrata,.avviso,.scritta', t.campo).forEach(n => n.remove()); $$('body>.vola').forEach(n => n.remove()); t.film.scoperte = null; t.vassoio.chiudi(); t.daCapoTutto({ info: this.info, pres: PRES, storia: storia(this.M, p), v: vista(this.M, p, !!this.arch.finita) }); this.segna(); }
  // la mossa dopo si vede succedere, come al tavolo. Premendo ancora mentre una sta andando, quella corre alla fine e ne parte un'altra: tante quante le volte che si e' premuto
  avanti() { this.resta = (this.resta || 0) + 1; if (this.inCorsa) { this.tav.film.salta = true; return this.inCorsa; } return this.inCorsa = this.corre().finally(() => { this.inCorsa = null; }); }
  async corre() { while (this.resta > 0 && !this.chiuso && this.p < this.M.length - 1) { await this.libero(); if (this.chiuso || !(this.resta > 0)) break; this.resta--; this.p++; this.segna(); this.tav.film.salta = this.resta > 0; for (const m of messaggi(this.M, this.p, !!this.arch.finita)) this.tav.ricevi(m); await attendi(0); while (this.tav.occupato && !this.chiuso) await attendi(25); } this.resta = 0; }
  async gioca() { if (this.p >= this.M.length - 1) this.mostra(0); this.va = true; this.segna(); while (this.va && !this.chiuso && this.p < this.M.length - 1) { await this.avanti(); if (!this.va || this.chiuso) break; const m = this.M[this.p], ms = (650 + 16 * (m.esito?.length || 0)) / this.v; for (let z = 0; z < ms && this.va && !this.chiuso; z += 40) await attendi(40); } this.va = false; if (!this.chiuso) this.segna(); }
}

// guarda solo se il file si puo' rivedere
Rivedi.Prova = class { constructor(arch, { dati }) { mosse(controlla(arch, dati), dati); } };
// la cronaca della partita che si rivede: si clicca una riga e il tavolo va li'
export function cronacaRivedi(r) { let giro = 0; return `<ol class="cro riv-cro">${r.M.map((m, i) => `${m.round !== giro ? (giro = m.round, `<li class="cro-r">Round ${m.round}</li>`) : ''}<li class="${m.lato < 0 ? '' : 'l' + m.lato}${i === r.p ? ' qui' : ''}" ${m.lato < 0 ? '' : `style="--c:${/--f:([^;]+)/.exec(stileFazione(r.x.f[m.lato].sigla))[1]}"`}><button type="button" data-mossa="${i}"><p>${esc(m.titolo)}</p>${m.esito ? `<p class="tenue">${esc(m.esito)}</p>` : ''}</button></li>`).join('')}</ol>`; }
