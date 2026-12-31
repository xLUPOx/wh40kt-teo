// La partita dentro la pagina, senza programma: la stessa stanza del server, con il motore nel browser. Serve alla versione da sola contro il bot.
import { Stanza } from '../comune/stanza.mjs';
import { memoria } from './dom.mjs';
export class Locale {
  constructor(M, dati) { this.M = M; this.dati = dati; this.stanze = new Map(); }
  amb() { return { M: this.M, dati: this.dati, dopo: f => setTimeout(f, 0), salva: (s, riga) => this.salva(s, riga) }; }
  // l'ultima partita resta nel browser, se il browser lo permette
  salva(s) { clearTimeout(this.t); this.t = setTimeout(() => memoria.scrivi('locale', { testa: s.testa(), righe: s.partita?.registro || [] }), 300); }
  crea(m) { const s = Stanza.crea(this.amb(), m); this.stanze.set(s.id, s); s.muovi(); return s; }
  ultima() { const x = memoria.leggi('locale'); if (!x?.testa) return null; try { if (this.stanze.has(x.testa.id)) return this.stanze.get(x.testa.id); const s = Stanza.riprendi(this.amb(), x.testa, x.righe); this.stanze.set(s.id, s); return s; } catch { return null; } }
  collega(s, ruolo, nome, ricevi) { const c = { ruolo, nome, manda: m => { const t = JSON.parse(JSON.stringify(m)); setTimeout(() => ricevi(t), 0); } }; s.entra(c); return { manda: m => { setTimeout(() => s.messaggio(c, m), 0); return true; }, chiudi: () => s.esce(c) }; }
}
