// Una partita: i posti, i passi, quello che ognuno puo' vedere, l'annulla, il bot, il salvataggio. Lo stesso file nel programma (Node) e nel browser.
// Le regole le decide il motore. Qui si decide solo che cosa esce, a chi e quando: la mano nemica mai, il risultato di un lancio solo dopo il click.
import { CAMPI, NC } from './motore.mjs';
export const VERSIONE = '0.9.1';
// i livelli del bot. Fino alla 0.6.0 "Normale" era il bot del simulatore, che adesso si chiama "Difficile": una partita di prima continua col bot di prima, e si legge col nome di adesso
export const LIVELLI = ['Facile', 'Normale', 'Difficile', 'Molto difficile'];
export const livelloOra = (liv, versione) => { const [a, b] = String(versione || VERSIONE).split('.').map(Number), n = LIVELLI[liv] ? liv : 1; return a === 0 && b < 7 ? [1, 2, 3, 3][n] : n; };
export const C = Object.fromEntries(CAMPI.map((c, i) => [c, i]));
export const FASE = { PREPARA: 0, OFFERTA: 1, TURNO: 2, FINITA: 3 };
// numeri delle azioni, nell'ordine del motore
export const K = Object.fromEntries('MOVE STALK SCOUT TELEPORT JUMP LEAD GUIDE CUT ATTACK MELEE CHARGE BREACH PUSHA PULL PUSHC FLAME PIERCE DEMO GRENADE BOMB SUPPRESS AREAS TILES ASSAULT REPO BACKSTEP BOLSTER SUPPORT COMMAND INSPIRE FORCE READY CONTROL CONCEAL RECON PRECON OATH SMOKE OVERWATCH MINE PORTAL DESPOIL JUICE WAAAGH TORMENT PLUS2PAIN MARKL PACT HUNKER READYSELF SKIP PLUS1 REBIRTH FORESEE PUTBACK SPAWN MUSTER GMOVE ORDER RELAY TRENCH EXPLORE SURGE SHADOW'.split(' ').map((k, i) => [k, i]));
export const tipoReclute = o => o[C.k] === K.SPAWN ? (o[C.x2] ? K.BOLSTER : K.SUPPORT) : o[C.k] === K.MUSTER ? (o[C.ct] === 1 ? K.SUPPORT : K.BOLSTER) : o[C.k];
export const quanteReclute = o => { const k = tipoReclute(o); return k === K.BOLSTER || k === K.SUPPORT || k === K.REBIRTH ? (o[C.k] === K.SPAWN ? 1 : o[C.x]) : 0; };
const bit = n => { let c = 0; for (n >>>= 0; n; n &= n - 1) c++; return c; };
const copia = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const da64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const somma = v => v.reduce((a, b) => a + b, 0);
// fatti dopo i quali non si torna indietro: si e' visto qualcosa di nuovo
const NUOVO = new Set(['dadi', 'pesca', 'mescola', 'fate', 'offerte', 'round', 'fineturno', 'fine']);
// differenze fra due stati, per salvare ogni passo in poco spazio e rivederlo senza motore
export function diff(a, b) { if (a === b) return undefined; if (typeof a !== 'object' || typeof b !== 'object' || !a || !b || Array.isArray(a) !== Array.isArray(b) || (Array.isArray(a) && a.length !== b.length)) return JSON.stringify(a) === JSON.stringify(b) ? undefined : { '=': b }; let r; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = k in b ? diff(a[k], b[k]) : { '-': 1 }; if (d !== undefined) (r ||= {})[k] = d; } return r; }
export function applica(a, d) { if (d === undefined || d === null) return a; if ('=' in d) return d['=']; const r = Array.isArray(a) ? a.slice() : { ...a }; for (const k of Object.keys(d)) { if (d[k] && d[k]['-']) delete r[k]; else r[k] = applica(r[k], d[k]); } return r; }

// quello che resta di un modulo: le prime voci le scrive il gioco, le altre la persona
export const CAMPI_MODULO = ['nome', 'giocatori', 'data', 'versione', 'durata', 'round', 'regole', 'obiettivo', 'osservazioni', 'strategia', 'piaciuto', 'migliorare'];
const dado = (a, b) => { let t = Math.imul(a ^ Math.imul(b + 1, 0x9E3779B1), 0x85EBCA6B); t ^= t >>> 13; t = Math.imul(t, 0xC2B2AE35); return ((t ^ t >>> 16) >>> 0) / 4294967296; };
export class Partita {
  constructor(M) { this.M = M; this.suAggiorna = () => {}; }
  // conf: {id, n (numero nel libro), sc (numero nel motore), fazioni [2], posti [{tipo:'umano'|'bot', nome, liv}], regole, obiettivo, seme [2]}
  static crea(M, conf, dati) { const p = new Partita(M); p.dati = dati; Object.assign(p, { conf: { ...conf, versione: VERSIONE }, creata: Date.now(), blob: null, st: null, fase: 'prep', prep: [null, null], registro: [], attesa: null, offerte: [null, null], conferma: [false, false], fate: [false, false], resto: null, pila: [], modulo: null, chiusa: null, livelli: conf.posti.map(x => x.liv ?? 1) }); p.preparaTutti(); return p; }
  umano(i) { return this.conf.posti[i].tipo === 'umano'; }

  // ---- preparazione: le varianti del mazzo iniziale e l'ingresso di chi puo' scegliere
  preparaUno(i, risposte) { const { sc, fazioni, seme } = this.conf, um = [0, 0], v = [], dom = []; um[i] = 1; for (let g = 0; g < 80; g++) { const r = this.M.nuova(sc, fazioni, seme, um, v); if (r.codice === 1) { const d = r.dom, q = risposte[v.length]; const x = d.op.includes(q) ? q : d.df; dom.push({ tipo: d.tipo, op: d.op, df: d.df, a: d.a, b: d.b, v: x }); v.push(x); continue; } if (r.codice) throw new Error(r.errore); const L = r.st.lati[i]; return { risposte: v, dom, pronto: false, mazzo: L.mazzo.map((n, k) => n + L.mano[k]), dove: L.u.map(u => u ? u[0] : -1) }; } throw new Error('preparazione senza fine'); }
  // dove compaiono le pedine, per disegnare la mappa prima di cominciare. Le mie come le ho scelte; dell'altro solo quelle che non puo' spostare, perche' la sua scelta si vede quando si comincia
  dovePrima(i, mie) { if (mie && this.prep[i].dove) return this.prep[i].dove; const p = (this.prima ||= [null, null])[i] ||= this.preparaUno(i, []), libere = new Set(p.dom.filter(d => d.tipo === 'ingresso').map(d => d.a)); return mie ? p.dove : p.dove.map((t, u) => libere.has(u) ? -1 : t); }
  preparaTutti() { for (let i = 0; i < 2; i++) { this.prep[i] = this.umano(i) ? this.preparaUno(i, []) : { risposte: [], dom: [], pronto: true }; if (!this.prep[i].dom.length || this.conf.guida) this.prep[i].pronto = true; } if (this.prep[0].pronto && this.prep[1].pronto) this.comincia(); }
  comincia() { const { sc, fazioni, seme, posti } = this.conf, r = this.M.nuova(sc, fazioni, seme, posti.map(p => p.tipo === 'umano' ? 1 : 0), [...this.prep[0].risposte, ...this.prep[1].risposte]); if (r.codice) throw new Error('la partita non parte: ' + JSON.stringify(r.dom || r.errore)); this.iniziata = Date.now(); this.blob = this.M.byte(); this.passa(r.ev, r.st, null, 'inizio', null); }

  // ---- fatti nuovi e stato nuovo. att: la domanda a cui il motore si e' fermato, o null se il comando e' finito
  // se fra i fatti ci sono i Fate Die, prima ognuno clicca il suo: il risultato e quello che segue aspettano in this.resto
  passa(ev, st, chi, che, att) {
    const f = ev.findIndex(e => e[0] === 'fate'), da = [0, 1].map(i => f >= 0 && this.umano(i)); if (!da[0] && !da[1]) { this.posa(ev, st, chi, che, att); return; }
    const testa = ev.slice(0, f), inizio = che === 'inizio', v = copia(inizio ? st : this.stVista); this.resto = { dadi: ev.filter(e => e[0] === 'fate'), coda: ev.slice(f).filter(e => e[0] !== 'fate'), st, chi, att }; this.fase = 'fate'; this.fate = da; this.attesa = null;
    if (inizio) { v.round = 0; for (const L of v.lati) { L.mazzo = L.mazzo.map((n, k) => n + L.mano[k]); L.mano = L.mano.map(() => 0); } } else { const o = testa.find(e => e[0] === 'offerte'), w = testa.find(e => e[0] === 'iniziativa'); for (let i = 0; i < 2; i++) { const L = v.lati[i]; if (o[1 + i] >= 0) { L.mano[o[1 + i]]--; L.offerta = o[1 + i]; } L.oath = -1; L.oathb = 0; } v.init = w[1]; } for (const L of v.lati) L.dado = -1;
    this.pila = []; this.stVista = v; this.scrivi(testa, chi, che, v); for (let i = 0; i < 2; i++) if (!da[i]) this.tiraFate(i, true); }
  posa(ev, st, chi, che, att) { this.attesa = att; this.stVista = st; if (att) this.fase = 'turno'; else { this.st = st; this.fase = st.fase === FASE.OFFERTA ? 'offerta' : st.fase === FASE.TURNO ? 'turno' : 'finita'; if (this.fase === 'offerta') this.nuovaOfferta(); if (this.fase === 'finita') this.finita = Date.now(); } if (this.fase !== 'turno' || ev.some(e => NUOVO.has(e[0]))) this.pila = []; this.scrivi(ev, chi, che, st); if (this.fase === 'offerta' && this.conferma[0] && this.conferma[1]) this.scopri(); }
  nuovaOfferta() { this.offerte = [null, null]; this.conferma = [false, false]; this.pila = []; const st = this.st; for (let i = 0; i < 2; i++) { if (somma(st.lati[i].mano) === 0) this.offerte[i] = -1, this.conferma[i] = true; else if (st.offerto[i]) this.offerte[i] = -2, this.conferma[i] = true; } }      // -2: Low Morale e Lost Synapse si offrono da sole; la carta la sa il motore
  scrivi(ev, chi, che, st, altro = {}) { const u = this.registro.length ? this.ultimo : null, d = u ? diff(u, st) : { '=': st }; this.ultimo = copia(st); const riga = { n: this.registro.length, t: Date.now() - this.creata, chi, che, ev, d, ...altro }; this.registro.push(riga); this.suAggiorna(riga); return riga; }

  // ---- comandi. Rendono null se va bene, altrimenti la frase da mostrare
  comando(i, m) {
    const f = this['cmd_' + m.t]; if (!f || !(i === 0 || i === 1)) return 'Comando sconosciuto.'; if (this.chiusa && m.t !== 'modulo') return 'La partita è chiusa.'; return f.call(this, i, m) || null; }
  cmd_prep(i, m) { if (this.fase !== 'prep' || this.prep[i].pronto) return 'La preparazione è già finita.'; if (!Array.isArray(m.risposte)) return 'Scelta non valida.'; this.prep[i] = this.preparaUno(i, m.risposte.slice(0, 80).map(Number)); if (m.ok) { this.prep[i].pronto = true; if (this.prep[0].pronto && this.prep[1].pronto) { this.comincia(); return; } } this.suAggiorna(null); }
  cmd_fate(i) { if (this.fase !== 'fate' || !this.fate[i]) return 'Non c’è un Fate Die da lanciare.'; this.tiraFate(i); }
  tiraFate(i, bot) { const e = this.resto.dadi.find(e => e[1] === i), v = copia(this.stVista); this.fate[i] = false; v.lati[i].dado = e[2]; this.stVista = v; this.scrivi([e], bot ? null : i, 'fate', v); if (this.fate[0] || this.fate[1]) return; const { coda, st, chi, att } = this.resto; this.resto = null; this.posa(coda, st, chi, 'dopo', att); }
  cmd_offerta(i, m) { if (this.fase !== 'offerta') return 'Adesso non si offre.'; if (this.conferma[0] && this.conferma[1]) return 'Le offerte sono già scoperte.'; const st = this.st; if (this.offerte[i] === -1) return 'Non hai carte da offrire.'; if (this.offerte[i] === -2) return 'Questa volta la carta si offre da sola.'; if (m.carta === null) { this.offerte[i] = null; this.conferma[i] = false; this.suAggiorna(null); return; } if (!Number.isInteger(m.carta) || !st.lati[i].mano[m.carta]) return 'Questa carta non è nella tua mano.'; this.offerte[i] = m.carta; this.conferma[i] = true; if (this.conferma[0] && this.conferma[1]) this.scopri(); else this.suAggiorna(null); }
  // le due offerte arrivano al motore insieme: la seconda scopre le carte e apre il turno, e li' il motore puo' gia' fare una domanda
  scopri() { const v = [0, 1].filter(i => this.offerte[i] >= 0); if (v.length === 2) { this.M.metti(this.blob); const r = this.M.offerta(v[0], this.offerte[v[0]]); if (r.codice) throw new Error('offerta: ' + r.errore); this.blob = this.M.byte(); } const u = v.at(-1); this.esegui(u === undefined ? { chi: null, tipo: 'scopri' } : { chi: null, tipo: 'offerte', lato: u, carta: this.offerte[u] }, []); }

  opzioni(i) { if (this.fase !== 'turno' || this.st.att !== i || this.attesa || !this.umano(i)) return null; if (this.opz?.n === this.registro.length) return this.opz.v; this.M.metti(this.blob); this.opz = { n: this.registro.length, v: this.M.opzioni(i) }; return this.opz.v; }
  reclutabili(i, o) { const kr = tipoReclute(o); this.M.metti(this.blob); return this.M.reclutabili(i, kr, o[C.sq]); }
  // la strada disegnata a mano, tessera per tessera. Il motore propone una sola strada fra quelle che valgono uguale: qui si cerca proprio quella, fra tutte quelle che l'unita' puo' fare. Rende la mossa con la strada nuova, o niente
  strada(i, o, via) { const v = via.map(Number), come = q => q.every((z, c) => c >= C.np && c <= C.p2 || c === C.ris || z === o[c]); this.M.metti(this.blob); return this.M.opzioniTutte(i).map(q => q[0]).find(q => q[C.np] === v.length && v.every((t, z) => q[C.p0 + z] === t) && come(q))?.slice(); }
  cmd_azione(i, m) {
    if (this.fase !== 'turno' || this.st.att !== i) return 'Non è il tuo turno.'; if (this.attesa) return 'Prima rispondi alla domanda.'; const ops = this.opzioni(i); const q = ops[m.op]; if (!q) return 'Questa mossa non si può più fare.'; let o = q[0].slice(); if (Array.isArray(m.via) && o[C.np] > 0 && m.via.length < 4) { const w = this.strada(i, o, m.via); if (!w) return 'Da quella parte l’unità non può passare.'; o = w; }
    // a chi tocca con Lead e Ready: solo un sottoinsieme di quello che il motore ha proposto
    if (Number.isInteger(m.mask)) { if ((m.mask & ~o[C.mask]) !== 0) return 'Queste unità non possono.'; if (o[C.k] === K.READY && (!m.mask || bit(m.mask) > Math.max(1, o[C.x]))) return 'Scegli fino a ' + o[C.x] + ' unità.'; if (o[C.k] !== K.READY && o[C.x2] >= 0 && (o[C.k] === K.LEAD) && bit(m.mask) > o[C.x2]) return 'Ne possono venire al massimo ' + o[C.x2] + '.'; o[C.mask] = m.mask; }
    let rec = []; const nr = quanteReclute(o); if (nr) { const L = this.reclutabili(i, o), max = Object.fromEntries(L); rec = (m.rec || []).map(Number); if (rec.length > nr) return 'Puoi prenderne al massimo ' + nr + '.'; const c = {}; for (const k of rec) { c[k] = (c[k] || 0) + 1; if (!(c[k] <= (max[k] || 0))) return 'Questa carta non è nella riserva.'; } if (!rec.length && L.length) return 'Scegli almeno una carta.'; }
    this.pila.push({ blob: this.blob, st: this.st, n: this.registro.length }); this.esegui({ chi: i, tipo: 'azione', campi: o, rec }, []);
  }
  cmd_fine(i) { if (this.fase !== 'turno' || this.st.att !== i) return 'Non è il tuo turno.'; if (this.attesa) return 'Prima rispondi alla domanda.'; if (this.st.lati[i].sospesi.length) return 'Prima finisci l’azione, o rinuncia.'; this.pila = []; this.esegui({ chi: i, tipo: 'fine' }, []); }
  // un comando si rifa' da capo con le risposte raccolte; escono solo i fatti nuovi
  esegui(cmd, risp, gia = null) {
    this.M.metti(this.blob); const r = cmd.tipo === 'azione' ? this.M.azione(cmd.chi, cmd.campi, cmd.rec, risp) : cmd.tipo === 'fine' ? this.M.fineTurno(cmd.chi, risp) : cmd.tipo === 'offerte' ? this.M.offerta(cmd.lato, cmd.carta, risp) : this.M.scopri(); if (r.codice === 2) { this.attesa = null; if (cmd.tipo === 'azione') this.pila.pop(); throw new Error('il motore rifiuta: ' + r.errore); }
    const primo = gia === null, ev = r.ev.slice(primo ? 0 : gia), att = r.codice === 1 ? { cmd, risp, n: r.ev.length, dom: r.dom } : null; if (primo && cmd.tipo === 'azione') ev.unshift(['gioca', cmd.chi, ...cmd.campi]); if (!att) this.blob = this.M.byte(); this.passa(ev, r.st, cmd.chi, primo ? cmd.tipo : 'segue', att);
    // un click lancia tutti i dadi dello stesso attacco
    const d = att?.dom; if (this.attesa === att && d?.tipo === 'dadi' && this.tirati && d.z > 0 && d.cosa === 'attacco' && this.tirati === JSON.stringify(d.att)) this.esegui(cmd, [...risp, 1], r.ev.length); }
  cmd_tira(i) { const a = this.attesa; if (!a || a.dom.tipo !== 'dadi' || a.dom.chi !== i) return 'Non ci sono dadi da lanciare.'; this.tirati = JSON.stringify(a.dom.att); const v = this.pila; this.esegui(a.cmd, [...a.risp, 1], a.n); this.tirati = null; void v; }
  cmd_risposta(i, m) { const a = this.attesa; if (!a || a.dom.tipo === 'dadi' || a.dom.chi !== i) return 'Non c’è una scelta da fare.'; if (!a.dom.op.includes(m.v) && !(a.dom.tipo === 'gruppo' && this.stradaGruppo(a, m.v))) return 'Questa scelta non è possibile.'; if (i !== a.cmd.chi) this.pila = []; this.esegui(a.cmd, [...a.risp, m.v], a.n); }
  // Group Move: una strada disegnata a mano che non e' fra quelle proposte. Si chiede al motore se la pedina la puo' fare, senza muovere niente
  stradaGruppo(a, v) { if (!Number.isInteger(v) || v < 0) return false; this.M.metti(this.blob); return this.M.azione(a.cmd.chi, a.cmd.campi, a.cmd.rec, [...a.risp, v]).codice !== 2; }
  puoAnnullare(i) { return (this.fase === 'turno' && this.st.att === i && this.pila.length > 0 && !(this.attesa && this.attesa.dom.chi !== i)); }
  cmd_annulla(i) { if (!this.puoAnnullare(i)) return 'Non si può annullare: dopo i dadi, una pescata o una scelta dell’avversario non si torna indietro.'; const p = this.pila.pop(); this.attesa = null; this.blob = p.blob; this.st = p.st; this.stVista = p.st; this.scrivi([['annullata', i]], i, 'annulla', p.st, { a: p.n }); }

  // ---- il bot. Un passo alla volta: chi chiama decide ogni quanto
  toccaAlBot() { if (this.chiusa) return -1; if (this.fase === 'offerta') { for (let i = 0; i < 2; i++) if (!this.umano(i) && !this.conferma[i]) return i; } if (this.fase === 'turno' && !this.attesa && !this.umano(this.st.att)) return this.st.att; return -1; }
  passoBot() { const i = this.toccaAlBot(); if (i < 0) return false; const l = this.livelli[i], liv = l > 3 ? l : livelloOra(l, this.conf.versione); this.M.metti(this.blob);
    if (this.fase === 'offerta') { const k = this.M.botOfferta(i, liv); this.blob = this.M.byte(); this.offerte[i] = k === -1 ? -1 : k; this.conferma[i] = true; if (this.conferma[0] && this.conferma[1]) this.scopri(); else this.suAggiorna(null); return true; }
    if (this.sbaglia(i)) return true; const m = this.M.botMossa(i, liv); this.blob = this.M.byte(); if (m) this.esegui({ chi: i, tipo: 'azione', campi: m.campi, rec: m.reclute.filter(k => k >= 0) }, []); else this.esegui({ chi: i, tipo: 'fine' }, []); return true; }

  // un bot per chi impara: ogni tanto (posti[i].sbaglia, da 0 a 1) gioca una carta a caso fra le mosse lecite. Il caso viene dal seme e dal passo: la stessa partita si puo' rifare
  sbaglia(i) { const q = this.conf.posti[i].sbaglia || 0, n = this.registro.length * 7, d = z => dado(this.conf.seme[0] ^ this.conf.seme[1], n + z), uno = (v, z) => v[Math.floor(d(z) * v.length)]; if (!q || this.st.lati[i].sospesi.length || d(0) >= q) return false;
    let v = this.M.opzioni(i).map(o => o[0]).filter(o => ![K.HUNKER, K.SKIP, K.READYSELF, K.PUTBACK].includes(o[C.k]) && !quanteReclute(o)); for (const c of ['card', 'k']) { const s = [...new Set(v.map(o => o[C[c]]))]; if (!s.length) return false; const x = uno(s, C[c] + 1); v = v.filter(o => o[C[c]] === x); } this.esegui({ chi: i, tipo: 'azione', campi: uno(v, 5), rec: [] }, []); return true; }

  // che cosa giocherebbe il bot al posto di una persona, con quello che vede lei. Il motore lavora su una copia: la partita non cambia
  consiglio(i, liv = 2) {
    if (this.fase === 'offerta' && !this.conferma[i] && this.umano(i)) { this.M.metti(this.blob); const k = this.M.botOfferta(i, liv); return this.st.lati[i].mano[k] ? { offerta: k } : null; }
    const ops = this.opzioni(i); if (!ops?.length) return null; this.M.metti(this.blob); const m = this.M.botMossa(i, liv); if (!m) { const z = ops.findIndex(q => q[0][C.k] === K.SKIP); return this.st.lati[i].sospesi.length ? z >= 0 ? { op: z, rec: [] } : null : { fine: true }; }
    const b = m.campi, arrivo = o => o[C.np] ? o[C.p0 + o[C.np] - 1] : -1; let best = -1, punti = -1; ops.forEach(([o], z) => { let s = 0; if (o[C.card] === b[C.card]) s += 50; if (o[C.k] === b[C.k]) s += 40; if (o[C.ai] === b[C.ai]) s += 10; if ((o[C.flags] & 1) === (b[C.flags] & 1)) s += 6; for (const c of ['u', 'tu', 'tt', 'ct', 'place', 'k2', 'cost', 'x']) if (o[C[c]] === b[C[c]]) s += 5; if (arrivo(o) === arrivo(b)) s += 8; if (s > punti) punti = s, best = z; });
    return { op: best, rec: m.reclute.filter(k => k >= 0) }; }

  // ---- quello che si puo' vedere. chi: 0, 1, oppure 's' per chi guarda
  vistaSt(st, chi) { if (!st || chi === 's' || this.fase === 'finita') return st; const v = { ...st, lati: st.lati.slice() }, j = 1 - chi, L = { ...st.lati[j] }; const due = this.dati?.fazioni[L.f]?.due, dk = this.dati?.fazioni[L.f]?.carte; L.manoN = somma(L.mano); L.mazzoN = somma(L.mazzo); if (due && dk) L.manoD = [0, 1].map(d => L.mano.reduce((a, n, k) => a + (dk[k].dk === d ? n : 0), 0)); L.coperte = L.mazzo.map((n, k) => n + L.mano[k]); L.mazzo = null; L.mano = null; L.cima = -1; v.lati[j] = L; return v; }
  vistaEv(ev, chi) { if (chi === 's' || this.fase === 'finita') return ev; const o = []; for (const e of ev) { if (e[0] === 'obbligo' && e[1] !== chi) continue; if (e[0] === 'pesca' && e[1] !== chi && e[2] >= 0) { o.push(['pesca', e[1], -1, e[3]]); continue; } if (e[0] === 'gioca' && e[1] !== chi && e[2 + C.k] === K.PUTBACK) { const x = e.slice(); x[2 + C.x] = -1; o.push(x); continue; } o.push(e); } return o; }
  vista(chi) {
    const v = { n: this.registro.length, fase: this.fase, st: this.vistaSt(this.stVista, chi), dom: null, ops: null, annulla: false, fate: this.fate.slice(), offerte: { fatta: this.conferma.slice(), mia: null } }; if (this.fase === 'prep') { v.prep = this.prep.map((p, i) => i === chi || chi === 's' ? p : { pronto: p.pronto }); v.campo = [0, 1].map(i => this.dovePrima(i, i === chi || chi === 's')); }
    if (this.fase === 'offerta') { if (chi === 's') v.offerte.tutte = this.offerte.slice(); else v.offerte.mia = this.offerte[chi]; if (chi !== 's' && this.offerte[chi] === -2) { const f = this.dati?.fazioni[this.conf.fazioni[chi]]; v.offerte.obbligo = f ? f.lm : -1; } }
    if (this.attesa) { const d = this.attesa.dom; v.dom = d.tipo === 'dadi' || d.chi === chi || chi === 's' || this.fase === 'finita' ? d : { tipo: d.tipo, chi: d.chi, a: d.tipo === 'carta' ? d.a : undefined, altrui: true }; }
    if (chi !== 's') { v.ops = this.opzioni(chi); v.annulla = this.puoAnnullare(chi); if (v.ops) { const r = {}; for (const [o] of v.ops) if (quanteReclute(o)) { const c = tipoReclute(o) + ':' + o[C.sq]; if (!r[c]) r[c] = this.reclutabili(chi, o); } v.rec = r; } } if (this.modulo?.[chi]) v.modulo = this.modulo[chi]; if (this.chiusa) v.chiusa = this.chiusa; return v;
  }
  // i passi gia' fatti, come li puo' vedere chi si collega adesso
  storia(chi) { return this.registro.map(r => ({ n: r.n, t: r.t, chi: r.chi, che: r.che, a: r.a, ev: this.vistaEv(r.ev, chi) })); }

  // ---- salvataggio
  testa() { const s = { v: 1, motore: this.M.firma, conf: this.conf, creata: this.creata, iniziata: this.iniziata, finita: this.finita, fase: this.fase, prep: this.prep, st: this.st, stVista: this.stVista, offerte: this.offerte, conferma: this.conferma, fate: this.fate, resto: this.resto, attesa: this.attesa, modulo: this.modulo, chiusa: this.chiusa, livelli: this.livelli, nreg: this.registro.length }; s.blob = this.blob ? b64(this.blob) : null; s.pila = this.pila.map(p => ({ blob: b64(p.blob), st: p.st, n: p.n })); return s; }
  static riprendi(M, s, registro) { if (s.fase !== 'finita' && (s.motore || M.firma) !== M.firma) throw Object.assign(new Error('motore ' + s.motore + ', qui ' + M.firma), { testo: 'Questa partita è cominciata con un’altra versione del gioco e non si può continuare con questa.' }); const p = new Partita(M); Object.assign(p, s, { blob: s.blob ? da64(s.blob) : null, pila: s.pila.map(q => ({ ...q, blob: da64(q.blob) })), registro: registro.slice(0, s.nreg) }); let st; for (const r of p.registro) st = applica(st, r.d); p.ultimo = st; return p; }
  // il file della partita: solo quando e' finita, perche' contiene le mani
  archivio() { return archivioDa(this, this.registro); }
  // il modulo di chi esce: 0 e 1 i giocatori, 's:codice' chi guardava. Ognuno rivede solo il suo; tutti insieme stanno nel file della partita
  cmd_modulo(i, m) { const chi = Object.keys(this.modulo ||= {}); if (!chi.includes(String(i)) && chi.length >= 40) return 'Troppi moduli.'; const d = {}; for (const k of CAMPI_MODULO) if (m.dati?.[k] !== undefined) d[k] = String(m.dati[k]).slice(0, 5000); this.modulo[i] = { ...d, quando: Date.now() }; this.suAggiorna(null); }
}
// p: una partita, o la testa di un salvataggio
export function archivioDa(p, righe) { if (!p || p.fase !== 'finita' && !p.chiusa) return null; return { gioco: 'Undaunted 40K online', formato: 1, versione: p.conf.versione, conf: p.conf, preparazione: p.prep.map(q => q.risposte), creata: p.creata, iniziata: p.iniziata, finita: p.finita, vince: p.st.vince, motivo: p.st.motivo, chiusa: p.chiusa, modulo: p.modulo, passi: righe }; }
export { diff as differenze, bit, somma, b64, da64, NC };
