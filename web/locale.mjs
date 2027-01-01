// La partita dentro la pagina, senza programma: serve alla versione da sola contro il bot. L'ultima partita resta nel browser, se il browser lo permette.
import { memoria } from './dom.mjs';
export class Locale {
  constructor(percorso = '') { this.percorso = percorso; this.righe = []; this.attese = {}; this.num = 0; const subito = () => { if (this.t) this.scrivi(); }; addEventListener('pagehide', subito); document.addEventListener('visibilitychange', () => { if (document.hidden) subito(); }); }
  async avvia(dati, wasm) {
    const arriva = m => this.arriva(m); try { this.w = new Worker(new URL('operaio.mjs', import.meta.url), { type: 'module' }); await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('tempo')), 12000); this.w.onmessage = e => { if (e.data.e === 'pronto') { clearTimeout(t); ok(); } else if (e.data.e === 'errore') no(new Error(e.data.testo)); }; this.w.onerror = e => { clearTimeout(t); no(new Error(e.message || 'filo a parte')); }; this.w.postMessage({ c: 'avvia', dati, wasm }); }); this.w.onmessage = e => arriva(e.data); this.w.onerror = e => arriva({ e: 'errore', cosa: 'filo', testo: e.message || 'il gioco si è fermato' }); this.di = m => this.w.postMessage(m); }
    catch (x) { console.warn('senza filo a parte:', x.message); this.w?.terminate(); this.w = null; const { capo } = await import('./operaio.mjs'); let pronto; const p = new Promise(r => { pronto = r; }), f = capo(m => { if (m.e === 'pronto') pronto(); else setTimeout(() => arriva(structuredClone(m)), 0); }); this.di = m => { setTimeout(() => f(m), 0); }; f({ c: 'avvia', dati, wasm }); await p; } }
  arriva(m) { if (m.e === 'msg') this.ricevi?.(m.m); else if (m.e === 'salva') { if (m.id !== this.id) { this.id = m.id; if (!this.ripresa) this.righe = []; this.ripresa = false; } if (m.riga) this.righe.push(m.riga); this.testa = m.testa; clearTimeout(this.t); this.t = setTimeout(() => this.scrivi(), 400); } else if (m.e === 'archivio') { this.attese.archivio?.(m.a); } else if (m.e === 'errore') { console.error('stanza:', m.testo); this.guasto?.(m); } }
  scrivi() { clearTimeout(this.t); this.t = null; if (this.testa) memoria.scrivi('locale', { testa: this.testa, righe: this.righe }); }
  butta() { this.testa = null; this.righe = []; memoria.scrivi('locale', null); }
  ultima() { const x = memoria.leggi('locale'); return x?.testa?.partita && x.testa.partita.fase !== 'finita' ? x : null; }
  collega(ricevi) { this.ricevi = ricevi; return { manda: m => { this.di({ c: 'msg', m: { ...m, i: ++this.num } }); return this.num; }, chiudi: () => { this.scrivi(); this.di({ c: 'esci' }); this.ricevi = null; } }; }
  crea(m) { this.ripresa = false; this.id = null; this.di({ c: 'crea', m }); } riprendi(x) { this.id = x.testa.id; this.ripresa = true; this.righe = x.righe; this.testa = x.testa; this.di({ c: 'riprendi', testa: x.testa, righe: x.righe }); }
  archivio() { return new Promise(r => { this.attese.archivio = r; this.di({ c: 'archivio' }); }); }
}
