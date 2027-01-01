// Il filo con il programma: WebSocket, e se non passa le stesse cose con richieste normali. Se cade si riprende da solo.
// Quello che la pagina manda resta in "sospese" finche' il programma non risponde che e' arrivato ("eco"). Se la rete cade nel mezzo parte di nuovo: ha un numero, e il programma non fa due volte la stessa cosa.
import { memoria } from './dom.mjs';
const WS = () => `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?`, APRE = 9000, TACE = 18000, RISPONDE = 7000, SCADE = 60000, LENTA = 450, ORA = () => performance.now();
export class Rete {
  // ricevi(messaggio); stato('ok' | 'cade' | 'lenta' | 'svelta')
  constructor({ p, c, nome, ricevi, stato }) {
    Object.assign(this, { p, c, nome, ricevi, stato, ok: false, chiuso: false, inCorso: false, tentativi: 0, falliti: Date.now() - memoria.leggi('senzaWs', 0) < 3600e3 ? 2 : 0, num: 0, sospese: [], sess: Math.random().toString(36).slice(2, 12).padEnd(6, 'x') });
    // la rete e' tornata, o la pagina torna davanti dopo il sonno del telefono: il filo puo' sembrare aperto e non esserlo piu'
    this.torna = () => { if (document.hidden || this.chiuso) return; if (this.ok) this.prova(5000); else this.subito(); };
    this.via = () => { if (this.k) navigator.sendBeacon?.('/api/lp/esci', JSON.stringify({ k: this.k })); };
    addEventListener('online', this.torna); addEventListener('pageshow', this.torna); addEventListener('pagehide', this.via); document.addEventListener('visibilitychange', this.torna); this.apri();
  }
  chi() { return { p: this.p, c: this.c, s: this.sess, nome: this.nome || '' }; }
  subito() { if (this.inCorso) return; this.tentativi = 0; clearTimeout(this.riprovo); this.apri(); }
  apri() {
    if (this.chiuso || this.inCorso) return; if (this.falliti >= 2) { this.lungo(); return; }
    this.inCorso = true; let vivo = false; const w = this.w = new WebSocket(WS() + new URLSearchParams(this.chi())), t = setTimeout(() => { if (!vivo) this.caduta(w, false); }, APRE);
    w.onmessage = e => { if (this.w !== w) return; if (!vivo) { vivo = true; clearTimeout(t); } this.sentito(); this.arriva(JSON.parse(e.data)); }; w.onclose = () => { clearTimeout(t); this.caduta(w, vivo); }; w.onerror = () => { };
  }
  // il filo w non c'e' piu': si riprova, sempre piu' di rado
  caduta(w, vivo) { if (this.w !== w) return; this.w = null; this.inCorso = false; clearTimeout(this.guarda); if (w) { w.onmessage = w.onclose = null; try { w.close(); } catch { /* era gia' chiuso */ } } if (this.chiuso) return; if (!vivo && ++this.falliti >= 2) { this.segna('cade'); this.lungo(); return; } this.poi(); }      // il WebSocket non passa: subito le richieste normali, senza aspettare
  poi() { this.segna('cade'); clearTimeout(this.riprovo); this.riprovo = setTimeout(() => this.apri(), Math.min(4000, 350 * 2 ** this.tentativi++)); }
  segna(s) { if (s === 'ok' || s === 'cade') this.ok = s === 'ok'; this.stato?.(s); }
  // ogni tanto si controlla che dall'altra parte ci sia ancora qualcuno
  sentito() { clearTimeout(this.guarda); this.guarda = setTimeout(() => this.prova(RISPONDE), TACE); }
  prova(ms) { clearTimeout(this.guarda); const w = this.w; if (this.k) { this.di({ t: 'ping' }, ms); return; } if (!w) return; try { w.send('{"t":"ping"}'); } catch { /* si richiude da solo */ } this.guarda = setTimeout(() => this.caduta(w, true), ms); }
  arriva(m) {
    if (m.t === 'pong') return; if (m.t === 'fuori') { this.chiudi(); this.ricevi(m); return; }
    if (m.t === 'eco') { this.sospese = this.sospese.filter(x => x.i > m.i); this.vigila(); }
    if (!this.ok) { this.tentativi = 0; if (this.w) { this.falliti = 0; memoria.scrivi('senzaWs', 0); } this.segna('ok'); this.ricevi(m); this.rimanda(); return; }
    this.ricevi(m);
  }

  // ripiego: una richiesta che aspetta novita', e una per ogni cosa da dire
  async lungo() {
    this.inCorso = true; let k = null; const chiedi = async (u, corpo, ms) => { const a = new AbortController(), t = setTimeout(() => a.abort(), ms); this.ferma = () => a.abort(); try { return await fetch(u, { ...(corpo ? { method: 'POST', body: JSON.stringify(corpo) } : {}), signal: a.signal, priority: 'high' }); } finally { clearTimeout(t); } };
    try { const r = await chiedi('/api/lp/entra', this.chi(), 15000), j = await r.json(); if (!j.k) { if (r.status === 404 || r.status === 400) { this.arriva({ t: 'fuori', testo: j.errore }); return; } throw new Error(r.status); } k = this.k = j.k; this.saggia(k, 4000); while (!this.chiuso && this.k === k) { const q = await chiedi('/api/lp/ascolta?k=' + k, null, 32000); if (!q.ok) throw new Error(q.status); for (const m of await q.json()) this.arriva(m); } }
    catch { if (this.k === k) this.k = null; this.inCorso = false; if (this.chiuso) return; if (this.passa) { this.passa = false; this.falliti = 0; } else this.falliti = this.tentativi % 3 === 1 ? 1 : 2; this.poi(); return; }      // una volta su tre si riprova anche il WebSocket
    this.inCorso = false; }
  // col ripiego si gioca, ma il WebSocket e' piu' svelto: ogni tanto si guarda se adesso passa
  saggia(k, fra) { clearTimeout(this.tSaggio); this.tSaggio = setTimeout(() => { if (this.k !== k || this.chiuso) return; let si = false; const w = new WebSocket(WS() + 'saggio=1'), t = setTimeout(() => w.close(), APRE); w.onmessage = () => { si = true; w.close(); }; w.onerror = () => { }; w.onclose = () => { clearTimeout(t); if (this.k !== k || this.chiuso) return; memoria.scrivi('senzaWs', si ? 0 : Date.now()); if (si && !this.sospese.length) { this.passa = true; this.ferma?.(); } else this.saggia(k, si ? 1500 : 60000); }; }, fra); }
  // una alla volta e in ordine: due richieste insieme possono sorpassarsi
  di(m, ms = 12000) { const k = this.k; this.fila = (this.fila || Promise.resolve()).then(async () => { if (this.k !== k) return; const a = new AbortController(), t = setTimeout(() => a.abort(), ms); try { const r = await fetch('/api/lp/manda', { method: 'POST', body: JSON.stringify({ k, m }), signal: a.signal, priority: 'high' }); if (!r.ok) throw new Error(r.status); } catch { if (this.k === k) this.ferma?.(); } finally { clearTimeout(t); } }); }

  // ---- quello che dice la pagina
  manda(m) { const x = { ...m, i: ++this.num }; this.sospese.push({ i: x.i, x, da: ORA() }); this.spedisci(x); this.vigila(); return x.i; }
  spedisci(x) { if (this.k) this.di(x); else if (this.ok && this.w?.readyState === 1) this.w.send(JSON.stringify(x)); }
  // il collegamento e' tornato: riparte quello che era rimasto a meta'. Le cose dette troppo tempo fa no: chi le aveva chieste vede il tavolo com'e' e decide di nuovo
  rimanda() { const v = this.sospese; this.sospese = v.filter(x => ORA() - x.da < SCADE); for (const x of this.sospese) this.spedisci(x.x); if (v.length && !this.sospese.length) this.ricevi({ t: 'eco', i: this.num }); this.vigila(); }
  vigila() { clearTimeout(this.tLenta); clearTimeout(this.tMuta); if (!this.sospese.length) { if (this.lenta) { this.lenta = false; this.segna('svelta'); } return; } this.tLenta = setTimeout(() => { if (this.sospese.length && !this.lenta) { this.lenta = true; this.segna('lenta'); } }, LENTA); this.tMuta = setTimeout(() => { if (this.ok && this.sospese.length) { if (this.k) this.ferma?.(); else this.caduta(this.w, true); } }, RISPONDE); }
  chiudi() { this.chiuso = true; removeEventListener('online', this.torna); removeEventListener('pageshow', this.torna); removeEventListener('pagehide', this.via); document.removeEventListener('visibilitychange', this.torna); for (const t of ['guarda', 'riprovo', 'tLenta', 'tMuta', 'tSaggio']) clearTimeout(this[t]); this.via(); this.w?.close(); this.ferma?.(); }
}
