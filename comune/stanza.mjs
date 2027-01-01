// Una stanza: la sala d'attesa, i posti, chi guarda, la partita e il bot. Non sa niente di rete: nel programma parla con i WebSocket, nella pagina da sola con il browser.
import { Partita, VERSIONE, livelloOra } from './partita.mjs';
const ALF = 'abcdefghjkmnpqrstuvwxyz23456789';
export function codice(n) { const b = new Uint8Array(n); crypto.getRandomValues(b); return Array.from(b, x => ALF[x % ALF.length]).join(''); }
const testo = (s, n = 40) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);
const numero = t => parseInt(t.nome);
// i semi della partita guidata: la prima mano ha un comandante, gli Scouts e chi combatte, e contro il bot facile vince anche chi gioca come lui
export const GUIDA = [106, 114, 129, 162, 204, 210, 227, 395];

export class Stanza {
  // amb: {M, dati, salva(stanza, riga|null), dopo(fn), ora}
  constructor(amb, id) { this.amb = amb; this.id = id; this.clienti = new Set(); this.visti = new Map(); this.partita = null; this.creata = Date.now(); this.toccata = Date.now(); }
  // m: {n (scenario o 0 = a caso), lato (0, 1, -1 a caso), contro ('amico'|'bot'), livello, nome, fazione, fazioneBot, regole, obiettivo}. altro: {nome, f}, solo per la rivincita: l'amico ha gia' nome e fazione, e si comincia subito
  static crea(amb, m) {
    const s = new Stanza(amb, codice(6)), sc = amb.dati.scenari, caso = !sc.some(x => numero(x) === +m.n), n = caso ? numero(sc[Math.floor(Math.random() * sc.length)]) : +m.n, lato = m.lato === 0 || m.lato === 1 ? m.lato : Math.random() < .5 ? 0 : 1, bot = m.contro === 'bot';
    s.chiavi = [codice(10), codice(10)]; s.chiaveS = codice(8); s.ospite = lato; s.sala = { n, caso, regole: testo(m.regole, 2000), obiettivo: testo(m.obiettivo, 1000), posti: [null, null], ...(bot && m.guida ? { guida: 1 } : {}) }; const faz = f => Number.isInteger(f) && f >= 0 && f < amb.dati.fazioni.length ? f : f === -1 ? Math.floor(Math.random() * amb.dati.fazioni.length) : null;
    s.sala.posti[lato] = { tipo: 'umano', nome: testo(m.nome, 24), f: faz(m.fazione) }; s.sala.posti[1 - lato] = bot ? { tipo: 'bot', nome: 'Il bot', liv: [0, 1, 2, 3].includes(m.livello) ? m.livello : 1, f: faz(m.fazioneBot ?? -1) } : { tipo: 'umano', nome: testo(m.altro?.nome, 24), f: m.altro ? faz(m.altro.f) : null }; s.forse(); s.salva(null); return s; }
  // la rivincita fra due persone: stessa mappa e stesse fazioni, volendo a lati scambiati. La apre solo chi ospita, che e' l'unico a poter creare partite; l'altro la puo' chiedere. Ognuno riceve il suo posto al tavolo nuovo
  rivincita(c, scambia) { const p = this.partita, h = this.ospite; if (p?.fase !== 'finita' || p.conf.posti.some(x => x.tipo === 'bot')) return; if (c.ruolo !== h || !c.crea || !this.amb.nuova) { const osp = [...this.clienti].filter(x => x.ruolo === h && x.crea); for (const x of osp) x.manda({ t: 'chiede', nome: p.conf.posti[c.ruolo].nome, scambia: !!scambia }); c.manda({ t: 'chiesta', nome: p.conf.posti[h].nome, arrivata: osp.length > 0 }); return; }
    const suo = i => this.sala.posti[i].nome, lato = scambia ? 1 - h : h, s = this.amb.nuova({ n: p.conf.n, lato, contro: 'amico', nome: suo(h), fazione: p.conf.fazioni[h], altro: { nome: suo(1 - h), f: p.conf.fazioni[1 - h] }, regole: p.conf.regole, obiettivo: p.conf.obiettivo }); for (const x of this.clienti) x.manda({ t: 'rivincita', id: s.id, c: x.ruolo === 's' ? s.chiaveS : s.chiavi[x.ruolo === h ? lato : 1 - lato], da: p.conf.posti[h].nome, mia: x === c }); }
  forse() { const p = this.sala.posti; if (this.partita || !p.every(x => x && Number.isInteger(x.f))) return; const n = this.sala.n, sc = this.amb.dati.scenari.find(x => numero(x) === n), seme = this.sala.guida ? [GUIDA[Math.floor(Math.random() * GUIDA.length)], 8] : [...crypto.getRandomValues(new Uint32Array(2))];
    const conf = { id: this.id, n, sc: sc.id, fazioni: p.map(x => x.f), posti: p.map((x, i) => ({ tipo: x.tipo, nome: x.nome || 'Player ' + (i + 1), liv: x.liv })), regole: this.sala.regole, obiettivo: this.sala.obiettivo, seme, ...(this.sala.guida ? { guida: 1 } : {}) }; this.monta(Partita.crea(this.amb.M, conf, this.amb.dati)); for (const riga of this.partita.registro) this.amb.salva?.(this, riga); }      // chi non ha niente da preparare ha gia' piu' di un passo
  monta(p) { this.partita = p; p.dati = this.amb.dati; p.suAggiorna = riga => { this.salva(riga); this.manda(riga); }; }
  salva(riga) { this.toccata = Date.now(); this.amb.salva?.(this, riga); }

  // ---- chi c'e'. c: {ruolo 0|1|'s', nome, manda(oggetto)}
  ruolo(chiave) { return chiave === this.chiavi[0] ? 0 : chiave === this.chiavi[1] ? 1 : chiave === this.chiaveS ? 's' : null; }
  // c.sess dice quale pagina e': se torna mentre il suo filo di prima sembra ancora aperto, quello vecchio si toglie
  entra(c) { if (c.sess) for (const x of [...this.clienti]) if (x.sess === c.sess) { this.clienti.delete(x); x.via?.(); } this.clienti.add(c); this.tutto(c); this.presenze(); this.muovi(); }
  esce(c) { if (this.clienti.delete(c)) this.presenze(); }
  chi() { const v = [...this.clienti]; return { posti: [0, 1].map(i => v.filter(c => c.ruolo === i).length), spettatori: v.filter(c => c.ruolo === 's').map(c => c.nome || 'Spettatore') }; }
  avvisa(testo, male) { for (const c of this.clienti) c.manda({ t: 'avviso', testo, male }); }
  // il link per internet e' cambiato o e' caduto: lo sa solo chi gioca sul PC che ospita, perche' tocca a lui mandare quello nuovo
  tunnel(s) { for (const c of this.clienti) if (c.locale) c.manda({ t: 'tunnel', ...s }); }
  presenze() { const p = this.chi(); for (const c of this.clienti) c.manda({ t: 'pres', ...p }); }
  info(c) { const p = this.partita; return { id: this.id, ruolo: c.ruolo, ospite: this.ospite, versione: VERSIONE, sala: { ...this.sala, posti: this.sala.posti.map(x => x && ({ ...x })) }, conf: p ? { ...p.conf, seme: undefined } : null, chiavi: c.ruolo === 's' ? { s: this.chiaveS } : { s: this.chiaveS, mia: this.chiavi[c.ruolo], ...(c.ruolo === this.ospite ? { amico: this.chiavi[1 - c.ruolo] } : {}) }, creata: this.creata, iniziata: p?.iniziata, finita: p?.finita, fuori: c.locale ? this.amb.fuori?.() : undefined }; }
  tutto(c) { const p = this.partita, m = { t: 'tutto', info: this.info(c), pres: this.chi() }; if (p) { m.v = p.vista(c.ruolo); m.storia = p.storia(c.ruolo); } c.manda(m); }
  manda(riga) { const p = this.partita; if (!p) return; for (const c of this.clienti) { const m = { t: 'agg', v: p.vista(c.ruolo) }; if (riga) { m.n = riga.n; m.che = riga.che; m.chi = riga.chi; m.a = riga.a; m.tm = riga.t; m.ev = p.vistaEv(riga.ev, c.ruolo); if (riga.che === 'inizio' || p.fase === 'finita') m.tempi = [p.iniziata, p.finita]; } c.manda(m); } }

  // ogni cosa detta da una pagina ha un numero. "eco" le dice che e' arrivata; se la rete cade e la pagina la ripete, qui non si fa due volte
  arriva(c, m) { const i = Number.isInteger(m?.i) ? m.i : 0; if (i && c.sess) { if (i <= (this.visti.get(c.sess) || 0)) { c.manda({ t: 'eco', i }); return; } this.visti.delete(c.sess); this.visti.set(c.sess, i); if (this.visti.size > 80) this.visti.delete(this.visti.keys().next().value); } try { this.messaggio(c, m); } catch (x) { console.error(this.id, 'messaggio', x); } if (i) c.manda({ t: 'eco', i }); }
  messaggio(c, m) {
    if (!m || typeof m !== 'object') return; if (m.t === 'ping') { c.manda({ t: 'pong', x: m.x }); return; } if (m.t === 'nome') { c.nome = testo(m.nome, 24); if (c.ruolo !== 's' && !this.partita) { this.sala.posti[c.ruolo].nome = c.nome; this.salva(null); this.sale(); } this.presenze(); return; } if (m.t === 'tutto') { this.tutto(c); return; }
    if (c.ruolo === 's') { if (m.t === 'modulo') { this.partita?.cmd_modulo('s:' + (testo(m.io, 16) || codice(6)), { dati: { ...m.dati, nome: c.nome || 'Spettatore' } }); return; } c.manda({ t: 'no', testo: 'Stai solo guardando.' }); return; }
    if (m.t === 'fazione') { if (this.partita) return c.manda({ t: 'no', testo: 'La partita è già cominciata.' }); const f = m.f === -1 ? Math.floor(Math.random() * this.amb.dati.fazioni.length) : m.f; if (!Number.isInteger(f) || f < 0 || f >= this.amb.dati.fazioni.length) return; const p = this.sala.posti[c.ruolo]; p.f = f; if (m.nome) p.nome = testo(m.nome, 24); this.forse(); this.salva(null); this.sale(); this.muovi(); return; }
    if (!this.partita) return; if (m.t === 'rivincita') { this.rivincita(c, m.scambia); return; } if (Number.isInteger(m.n) && m.n !== this.partita.registro.length && m.t !== 'modulo') { c.manda({ t: 'no', testo: '', vecchio: true, v: this.partita.vista(c.ruolo) }); return; }      // la pagina era indietro: riceve lo stato e riprova
    // il consiglio c'e' solo contro il bot: in due sarebbe un aiuto che l'altro non vede
    if (m.t === 'consiglio') { const p = this.partita; let r = null; if (p.conf.posti.some(x => x.tipo === 'bot')) try { r = p.consiglio(c.ruolo); } catch (x) { console.error(this.id, 'consiglio', x); } c.manda({ t: 'consiglio', n: p.registro.length, ...(r || { niente: true }) }); return; }
    let e; try { e = this.partita.comando(c.ruolo, m); } catch (x) { console.error(this.id, x); this.ripara(x); e = 'Qualcosa non ha funzionato, ma la partita è salva: riprova.'; } if (e) c.manda({ t: 'no', testo: e, v: this.partita.vista(c.ruolo) }); this.muovi(); }
  sale() { for (const c of this.clienti) this.tutto(c); }
  // il bot gioca un passo per volta, cosi' le altre stanze non aspettano
  muovi() { if (this.inMoto || this.inRiparo || !this.partita || this.partita.toccaAlBot() < 0) return; this.inMoto = true; const giro = () => { let ancora = false; try { ancora = this.partita.passoBot(); this.guai = 0; } catch (x) { console.error(this.id, 'bot', x); this.ripara(x, true); } if (ancora && this.partita.toccaAlBot() >= 0) this.amb.dopo(giro); else this.inMoto = false; }; this.amb.dopo(giro); }

  // qualcosa si e' rotto a meta' di un passo: il motore si riapre e la partita riparte dall'ultimo passo salvato. Se a rompersi e' sempre il bot, alla seconda passa il turno
  async ripara(x, bot) { if (this.inRiparo) return; this.inRiparo = true; try { await this.amb.guasto?.(x); const t = this.amb.rileggi?.(this.id); if (t?.testa.partita) this.monta(Partita.riprendi(this.amb.M, t.testa.partita, t.righe)); const p = this.partita, i = p.toccaAlBot(); this.guai = bot ? (this.guai || 0) + 1 : 0; if (bot && this.guai > 1 && p.fase === 'turno' && i >= 0) p.esegui({ chi: i, tipo: 'fine' }, []); this.sale(); } catch (e) { console.error(this.id, 'riparo', e); } this.inRiparo = false; if ((this.guai || 0) < 6) this.muovi(); }
  testa() { return { v: 1, id: this.id, chiavi: this.chiavi, chiaveS: this.chiaveS, ospite: this.ospite, creata: this.creata, toccata: this.toccata, sala: this.sala, partita: this.partita ? this.partita.testa() : null }; }
  static riprendi(amb, t, righe) { const s = new Stanza(amb, t.id); Object.assign(s, { chiavi: t.chiavi, chiaveS: t.chiaveS, ospite: t.ospite, creata: t.creata, toccata: t.toccata, sala: t.sala }); if (t.partita) { const p = Partita.riprendi(amb.M, t.partita, righe); p.dati = amb.dati; s.partita = null; s.monta(p); } return s; }
  riassunto() { return riassunto(this); }
}
// la partita in poche righe, per l'elenco. t: una stanza aperta, o la testa di un salvataggio: i nomi dentro sono gli stessi. Niente chiavi e niente carte
export function riassunto(t) { const p = t.partita, s = p?.st, c = p?.conf; return { id: t.id, n: t.sala.n, creata: t.creata, toccata: t.toccata, ospite: t.ospite, posti: t.sala.posti.map((x, i) => x && { tipo: x.tipo, nome: c?.posti[i].nome || x.nome, f: x.f, ...(x.tipo === 'bot' ? { liv: livelloOra(x.liv, c?.versione) } : {}) }), stato: !p ? 'sala' : p.fase === 'finita' ? 'finita' : 'in corso', round: s?.round ?? 0, vince: s?.vince ?? -1, motivo: s?.motivo ?? 0, punti: s ? s.lati.map(L => [L.punti || 0, L.score || 0]) : null, iniziata: p?.iniziata || 0, finita: p?.finita || 0, versione: c?.versione || '', moduli: Object.keys(p?.modulo || {}).length, modulo: p?.modulo || null }; }
