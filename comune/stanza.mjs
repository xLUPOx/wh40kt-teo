// Una stanza: la sala d'attesa, i posti, chi guarda, la partita e il bot. Non sa niente di rete: nel programma parla con i WebSocket, nella pagina da sola con il browser.
import { Partita, VERSIONE } from './partita.mjs';
const ALF = 'abcdefghjkmnpqrstuvwxyz23456789';
export function codice(n) { const b = new Uint8Array(n); crypto.getRandomValues(b); return Array.from(b, x => ALF[x % ALF.length]).join(''); }
const testo = (s, n = 40) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);
const numero = t => parseInt(t.nome);
// i semi della partita guidata: la prima mano ha un comandante, gli Scouts e chi combatte, e il bot al mio posto vince a ogni livello
const GUIDA = [22, 37, 60, 88, 97, 106, 125];

export class Stanza {
  // amb: {M, dati, salva(stanza, riga|null), dopo(fn), ora}
  constructor(amb, id) { this.amb = amb; this.id = id; this.clienti = new Set(); this.partita = null; this.creata = Date.now(); this.toccata = Date.now(); }
  // m: {n (scenario o 0 = a caso), lato (0, 1, -1 a caso), contro ('amico'|'bot'), livello, nome, fazione, fazioneBot, regole, obiettivo}
  static crea(amb, m) {
    const s = new Stanza(amb, codice(6)), sc = amb.dati.scenari, caso = !sc.some(x => numero(x) === +m.n), n = caso ? numero(sc[Math.floor(Math.random() * sc.length)]) : +m.n, lato = m.lato === 0 || m.lato === 1 ? m.lato : Math.random() < .5 ? 0 : 1, bot = m.contro === 'bot';
    s.chiavi = [codice(10), codice(10)]; s.chiaveS = codice(8); s.ospite = lato; s.sala = { n, caso, regole: testo(m.regole, 2000), obiettivo: testo(m.obiettivo, 1000), posti: [null, null], ...(bot && m.guida ? { guida: 1 } : {}) }; const faz = f => Number.isInteger(f) && f >= 0 && f < amb.dati.fazioni.length ? f : f === -1 ? Math.floor(Math.random() * amb.dati.fazioni.length) : null;
    s.sala.posti[lato] = { tipo: 'umano', nome: testo(m.nome, 24), f: faz(m.fazione) }; s.sala.posti[1 - lato] = bot ? { tipo: 'bot', nome: 'Il bot', liv: [0, 1, 2, 3].includes(m.livello) ? m.livello : 1, f: faz(m.fazioneBot ?? -1) } : { tipo: 'umano', nome: '', f: null }; s.forse(); s.salva(null); return s; }
  forse() { const p = this.sala.posti; if (this.partita || !p.every(x => x && Number.isInteger(x.f))) return; const n = this.sala.n, sc = this.amb.dati.scenari.find(x => numero(x) === n), seme = this.sala.guida ? [GUIDA[Math.floor(Math.random() * GUIDA.length)], 8] : [...crypto.getRandomValues(new Uint32Array(2))];
    const conf = { id: this.id, n, sc: sc.id, fazioni: p.map(x => x.f), posti: p.map((x, i) => ({ tipo: x.tipo, nome: x.nome || 'Player ' + (i + 1), liv: x.liv, ...(this.sala.guida && x.tipo === 'bot' ? { sbaglia: .5 } : {}) })), regole: this.sala.regole, obiettivo: this.sala.obiettivo, seme, ...(this.sala.guida ? { guida: 1 } : {}) }; this.monta(Partita.crea(this.amb.M, conf, this.amb.dati)); for (const riga of this.partita.registro) this.amb.salva?.(this, riga); }      // chi non ha niente da preparare ha gia' piu' di un passo
  monta(p) { this.partita = p; p.dati = this.amb.dati; p.suAggiorna = riga => { this.salva(riga); this.manda(riga); }; }
  salva(riga) { this.toccata = Date.now(); this.amb.salva?.(this, riga); }

  // ---- chi c'e'. c: {ruolo 0|1|'s', nome, manda(oggetto)}
  ruolo(chiave) { return chiave === this.chiavi[0] ? 0 : chiave === this.chiavi[1] ? 1 : chiave === this.chiaveS ? 's' : null; }
  entra(c, visto = -1) { this.clienti.add(c); this.tutto(c, visto); this.presenze(); this.muovi(); }
  esce(c) { if (this.clienti.delete(c)) this.presenze(); }
  chi() { const v = [...this.clienti]; return { posti: [0, 1].map(i => v.filter(c => c.ruolo === i).length), spettatori: v.filter(c => c.ruolo === 's').map(c => c.nome || 'Spettatore') }; }
  presenze() { const p = this.chi(); for (const c of this.clienti) c.manda({ t: 'pres', ...p }); }
  info(c) { const p = this.partita; return { id: this.id, ruolo: c.ruolo, ospite: this.ospite, versione: VERSIONE, sala: { ...this.sala, posti: this.sala.posti.map(x => x && ({ ...x })) }, conf: p ? { ...p.conf, seme: undefined } : null, chiavi: c.ruolo === 's' ? { s: this.chiaveS } : { s: this.chiaveS, mia: this.chiavi[c.ruolo], ...(c.ruolo === this.ospite ? { amico: this.chiavi[1 - c.ruolo] } : {}) }, creata: this.creata, iniziata: p?.iniziata, finita: p?.finita }; }
  tutto(c) { const p = this.partita, m = { t: 'tutto', info: this.info(c), pres: this.chi() }; if (p) { m.v = p.vista(c.ruolo); m.storia = p.storia(c.ruolo); } c.manda(m); }
  manda(riga) { const p = this.partita; if (!p) return; for (const c of this.clienti) { const m = { t: 'agg', v: p.vista(c.ruolo) }; if (riga) { m.n = riga.n; m.che = riga.che; m.chi = riga.chi; m.a = riga.a; m.tm = riga.t; m.ev = p.vistaEv(riga.ev, c.ruolo); } c.manda(m); } }

  messaggio(c, m) {
    if (!m || typeof m !== 'object') return; if (m.t === 'ping') { c.manda({ t: 'pong', x: m.x }); return; } if (m.t === 'nome') { c.nome = testo(m.nome, 24); if (c.ruolo !== 's' && !this.partita) { this.sala.posti[c.ruolo].nome = c.nome; this.salva(null); this.sale(); } this.presenze(); return; } if (m.t === 'tutto') { this.tutto(c); return; }
    if (c.ruolo === 's') { if (m.t === 'modulo') { this.partita?.cmd_modulo('s:' + (testo(m.io, 16) || codice(6)), { dati: { ...m.dati, nome: c.nome || 'Spettatore' } }); return; } c.manda({ t: 'no', testo: 'Stai solo guardando.' }); return; }
    if (m.t === 'fazione') { if (this.partita) return c.manda({ t: 'no', testo: 'La partita è già cominciata.' }); const f = m.f === -1 ? Math.floor(Math.random() * this.amb.dati.fazioni.length) : m.f; if (!Number.isInteger(f) || f < 0 || f >= this.amb.dati.fazioni.length) return; const p = this.sala.posti[c.ruolo]; p.f = f; if (m.nome) p.nome = testo(m.nome, 24); this.forse(); this.salva(null); this.sale(); this.muovi(); return; }
    if (!this.partita) return; if (Number.isInteger(m.n) && m.n !== this.partita.registro.length && m.t !== 'modulo') { c.manda({ t: 'no', testo: '', vecchio: true, v: this.partita.vista(c.ruolo) }); return; }      // la pagina era indietro: riceve lo stato e riprova
    // il consiglio c'e' solo contro il bot: in due sarebbe un aiuto che l'altro non vede
    if (m.t === 'consiglio') { const p = this.partita; let r = null; if (p.conf.posti.some(x => x.tipo === 'bot')) try { r = p.consiglio(c.ruolo); } catch (x) { console.error(this.id, 'consiglio', x); } c.manda({ t: 'consiglio', n: p.registro.length, ...(r || { niente: true }) }); return; }
    let e; try { e = this.partita.comando(c.ruolo, m); } catch (x) { console.error(this.id, x); e = 'Qualcosa non ha funzionato: ' + x.message; } if (e) c.manda({ t: 'no', testo: e, v: this.partita.vista(c.ruolo) }); this.muovi(); }
  sale() { for (const c of this.clienti) this.tutto(c); }
  // il bot gioca un passo per volta, cosi' le altre stanze non aspettano
  muovi() { if (this.inMoto || !this.partita || this.partita.toccaAlBot() < 0) return; this.inMoto = true; const giro = () => { let ancora = false; try { ancora = this.partita.passoBot(); } catch (x) { console.error(this.id, 'bot', x); } if (ancora && this.partita.toccaAlBot() >= 0) this.amb.dopo(giro); else this.inMoto = false; }; this.amb.dopo(giro); }

  testa() { return { v: 1, id: this.id, chiavi: this.chiavi, chiaveS: this.chiaveS, ospite: this.ospite, creata: this.creata, toccata: this.toccata, sala: this.sala, partita: this.partita ? this.partita.testa() : null }; }
  static riprendi(amb, t, righe) { const s = new Stanza(amb, t.id); Object.assign(s, { chiavi: t.chiavi, chiaveS: t.chiaveS, ospite: t.ospite, creata: t.creata, toccata: t.toccata, sala: t.sala }); if (t.partita) { const p = Partita.riprendi(amb.M, t.partita, righe); p.dati = amb.dati; s.partita = null; s.monta(p); } return s; }
  riassunto() { const p = this.partita, d = this.amb.dati; return { id: this.id, n: this.sala.n, creata: this.creata, toccata: this.toccata, posti: this.sala.posti.map(x => x && { tipo: x.tipo, nome: x.nome, f: x.f }), stato: !p ? 'sala' : p.fase === 'finita' ? 'finita' : 'in corso', round: p?.st?.round ?? 0, vince: p?.st?.vince ?? -1, motivo: p?.st?.motivo ?? 0, chiavi: this.chiavi, chiaveS: this.chiaveS, ospite: this.ospite, scenario: d.scenari.find(x => numero(x) === this.sala.n).nome }; }
}
