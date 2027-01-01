// Il motore in WebAssembly visto da JavaScript. Lo stesso file per il programma (Node) e per il browser.
// Una partita e' un blocco di byte: qui dentro ce n'e' una sola alla volta, le altre stanno fuori e si rimettono dentro quando servono.
export const CAMPI = ['card', 'ai', 'ru', 'k', 'u', 'place', 'x', 'lo', 'hi', 'sq', 'tu', 'tt', 'ct', 'np', 'p0', 'p1', 'p2', 'k2', 'x2', 'rem', 'cost', 'src', 'mask', 'flags', 'extra', 'ris'];
export const NC = CAMPI.length;
// cambia quando cambia la forma dello Stato in engine.hpp: una partita salvata prima non si puo' rimettere in un motore diverso
export const FORMA = 1;
const TD = new TextDecoder();

export async function apriMotore(bytes) {
  let mem; const vista = () => new DataView(mem.buffer);
  const wasi = {
    fd_write(fd, iovs, n, nw) { const d = vista(); let t = 0, s = ''; for (let i = 0; i < n; i++) { const p = d.getUint32(iovs + 8 * i, true), l = d.getUint32(iovs + 8 * i + 4, true); s += TD.decode(new Uint8Array(mem.buffer, p, l)); t += l; } d.setUint32(nw, t, true); if (s.trim()) console.error('[motore]', s.trim()); return 0; },
    proc_exit(c) { throw new Error('il motore si e\' fermato, codice ' + c); },
    clock_time_get(id, pr, p) { vista().setBigUint64(p, 0n, true); return 0; },
    random_get(p, n) { new Uint8Array(mem.buffer, p, n).fill(7); return 0; },
    environ_sizes_get(a, b) { vista().setUint32(a, 0, true); vista().setUint32(b, 0, true); return 0; }, environ_get: () => 0,
    args_sizes_get(a, b) { vista().setUint32(a, 0, true); vista().setUint32(b, 0, true); return 0; }, args_get: () => 0,
  };
  const imp = { wasi_snapshot_preview1: new Proxy(wasi, { get: (t, k) => t[k] || (() => 8) }) };
  const mod = bytes instanceof WebAssembly.Module ? bytes : await WebAssembly.compile(bytes);
  const ist = await WebAssembly.instantiate(mod, imp), X = ist.exports; mem = X.memory; X._initialize?.(); X.avvia(1);
  const n = X.mem_n(), dove = X.mem(), dIn = X.ingresso();
  const esce = () => TD.decode(new Uint8Array(mem.buffer, X.testo_p(), X.testo_n()));
  const entra = v => { const a = new Int32Array(mem.buffer, dIn, 1024); for (let i = 0; i < v.length; i++) a[i] = v[i]; };
  const legge = k => Array.from(new Int32Array(mem.buffer, dIn, k));
  const M = {
    firma: FORMA + ':' + n, X, esce, stato: () => { X.stato(); return JSON.parse(esce()); },
    byte: () => new Uint8Array(mem.buffer, dove, n).slice(),              // la partita che c'e' dentro adesso
    metti(b) { new Uint8Array(mem.buffer, dove, n).set(b); },
    catalogo: () => { X.catalogo(); return JSON.parse(esce()); },
    // ogni comando rende {codice, ev, dom, st}: 0 fatto, 1 manca una risposta, 2 non si puo'
    nuova(sc, f, seme, um, risp = []) { entra(risp); const c = X.nuova(sc, f[0], f[1], seme[0] >>> 0, seme[1] >>> 0, um[0] ? 1 : 0, um[1] ? 1 : 0, risp.length); return { codice: c, ...JSON.parse(esce()) }; },
    offerta(chi, carta, risp = []) { entra([carta, ...risp]); const c = X.comando(1, chi, risp.length); return { codice: c, ...JSON.parse(esce()) }; },
    azione(chi, campi, reclute = [], risp = []) { entra([...campi, reclute.length, ...[0, 1, 2, 3].map(z => reclute[z] ?? -1), ...risp]); const c = X.comando(2, chi, risp.length); return { codice: c, ...JSON.parse(esce()) }; },
    fineTurno(chi, risp = []) { entra([0, ...risp]); const c = X.comando(3, chi, risp.length); return { codice: c, ...JSON.parse(esce()) }; },
    scopri() { entra([0]); const c = X.comando(4, 0, 0); return { codice: c, ...JSON.parse(esce()) }; },
    opzioni(chi) { X.opzioni(chi); return JSON.parse(esce()); },
    opzioniTutte(chi) { X.opzioni_tutte(chi); return JSON.parse(esce()); },
    reclutabili(chi, tipo, sq) { X.reclutabili(chi, tipo, sq); return JSON.parse(esce()); },
    botOfferta: (chi, liv) => X.bot_offerta(chi, liv),
    botMossa(chi, liv) { if (!X.bot_mossa(chi, liv)) return null; const v = legge(NC + 5); return { campi: v.slice(0, NC), reclute: v.slice(NC + 1, NC + 1 + v[NC]) }; },
    banco(cosa, i = 0, a = 0, b = 0, c = 0, v = null) { if (v) entra(v); if (X.banco(cosa, i, a, b, c)) throw new Error('banco: ' + [cosa, i, a, b, c]); },      // solo per le prove delle regole
    provaMano: (ordine, errore) => X.prova_mano(ordine, errore), provaDue: (centesimi, lock = 0, op = 0) => X.prova_due(centesimi, lock, op), valori: (i, liv) => { X.valori(i, liv); return JSON.parse(esce()); }, provaAvanti: (n, round, quante = 3, sicuro = 130) => X.prova_avanti(n, round, quante, sicuro), provaNascosto: (i, liv, seme) => X.prova_nascosto(i, liv, seme),
    provaPartita(sc, a, b, seme, log = 1) { const r = X.prova_partita(sc, a, b, seme, log), [v, h] = esce().split(' '); return { round: r, vince: +v, impronta: h }; },
    provaPassi(sc, a, b, seme) { const r = X.prova_passi(sc, a, b, seme), [v, h] = esce().split(' '); return { round: r, vince: +v, impronta: h }; },
  };
  return M;
}
