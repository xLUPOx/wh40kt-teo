// I suoni: carta, cartone e legno. Carte, dadi e pezzi sono registrati (Casino Audio di Kenney, CC0: strumenti/prendi_suoni.sh); tamburi e legnetti nascono qui, da rumore e poche note.
import { memoria } from './dom.mjs';
const letto = memoria.leggi('suoni', 2); let livello = letto === true ? 2 : letto === false ? 0 : +letto, cx = null, uscita = null, rumore = null; if (Number.isNaN(livello)) livello = 2; const banca = new Map(), ultimo = {}, prima = {};
// nome registrato: quante varianti
const FILE = { posa: 3, pesca: 4, mescola: 1, ventaglio: 1, spinta: 1, scuoti: 2, tanti: 3, uno: 3, pezzo: 3, segna: 2, pila: 1, gira: 1 };
// i suoni registrati arrivano tutti insieme, in un file solo: uno per uno, con la rete lenta, farebbero aspettare le mosse. {nome: mp3 in base64}
let pacco = null; const prendi = () => pacco ||= fetch(new URL('suoni/tutti.json', import.meta.url), { priority: 'low' }).then(r => r.ok ? r.json() : Promise.reject(r.status)).catch(() => { pacco = null; return {}; });
// quando il tavolo e' pronto e non succede niente si portano avanti
export function prepara() { if (livello) setTimeout(prendi, 1500); }
export const volume = () => livello; export function metteVolume(v) { livello = v; memoria.scrivi('suoni', v); if (uscita) uscita.gain.value = FORZA[v]; if (v) suona('posa'); }
const FORZA = [0, .28, .75];

// il browser lascia suonare solo dopo un gesto: li' si apre l'audio e si caricano i file
function apri() { if (cx || !livello) return; const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return; try { cx = new A(); } catch { return; } uscita = cx.createGain(); uscita.gain.value = FORZA[livello]; const c = cx.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; uscita.connect(c).connect(cx.destination); const n = cx.createBuffer(1, cx.sampleRate, cx.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; rumore = n; prendi().then(v => { for (const [f, b] of Object.entries(v)) cx.decodeAudioData(Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer).then(x => banca.set(f, x)).catch(() => { }); }); }
// su iPhone l'audio si puo' accendere solo quando il dito si alza, non quando si posa: per questo servono anche gli altri
for (const g of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) globalThis.addEventListener?.(g, () => { apri(); if (cx?.state === 'suspended') cx.resume(); }, { capture: true, passive: true });

// un file: forza, taglio in secondi, intonazione appena diversa ogni volta e mai due volte di fila la stessa variante
function nastro(k, v = 1, taglia = 0, dopo = 0) { const z = FILE[k]; let i = 1 + Math.floor(Math.random() * z); if (z > 1 && i === prima[k]) i = i % z + 1; prima[k] = i; const b = banca.get(k + (z > 1 ? i : '')); if (!b) return; const s = cx.createBufferSource(), g = cx.createGain(), t = cx.currentTime + dopo; s.buffer = b; s.playbackRate.value = .96 + Math.random() * .08; g.gain.setValueAtTime(v, t); if (taglia) { g.gain.setValueAtTime(v, t + taglia * .6); g.gain.exponentialRampToValueAtTime(.001, t + taglia); } s.connect(g).connect(uscita); s.start(t); if (taglia) s.stop(t + taglia); }
// un tamburo: una nota che scende
function tamburo(da, a, durata, v = 1, dopo = 0) { const o = cx.createOscillator(), g = cx.createGain(), t = cx.currentTime + dopo; o.frequency.setValueAtTime(da, t); o.frequency.exponentialRampToValueAtTime(a, t + durata * .6); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.001, t + durata); o.connect(g).connect(uscita); o.start(t); o.stop(t + durata + .02); }
// un soffio di rumore filtrato: polvere, colpi, esplosioni
function soffio(da, a, durata, v = .4, dopo = 0, tipo = 'lowpass') { const s = cx.createBufferSource(), f = cx.createBiquadFilter(), g = cx.createGain(), t = cx.currentTime + dopo; s.buffer = rumore; f.type = tipo; f.frequency.setValueAtTime(da, t); f.frequency.exponentialRampToValueAtTime(a, t + durata); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + durata); s.connect(f).connect(g).connect(uscita); s.start(t, Math.random() * .4); s.stop(t + durata + .02); }
// un legnetto intonato
function legno(nota, v = .3, dopo = 0) { const t = cx.currentTime + dopo; for (const [m, w, d] of [[1, 1, .34], [3.93, .32, .09], [9.2, .12, .035]]) { const o = cx.createOscillator(), g = cx.createGain(); o.frequency.value = nota * m; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v * w, t + .003); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(uscita); o.start(t); o.stop(t + d + .02); } }

const SUONI = {
  carta: () => nastro('posa', .9), pesca: () => nastro('pesca', .42), annulla: () => nastro('pesca', .6), mescola: () => nastro('mescola', .5, .85), scopri: () => { nastro('posa', .9); nastro('posa', .7, 0, .09); }, persa: () => nastro('spinta', .9),
  scuoti: () => nastro('scuoti', .6, .7), dadi: n => nastro(n > 1 ? 'tanti' : 'uno', 1), fate: () => nastro('uno', .9),
  passo: () => nastro('pezzo', .8), entra: () => { nastro('pezzo', 1); tamburo(150, 80, .09, .22); }, segnalino: () => nastro('segna', .55), controllo: () => { nastro('pila', .9); legno(392, .2, .05); legno(523.3, .22, .15); }, gira: () => nastro('gira', .9),
  colpo: () => { tamburo(170, 46, .24, .85); soffio(2600, 260, .13, .42); }, manca: () => { soffio(1500, 420, .13, .5); tamburo(200, 130, .06, .16); }, rotta: () => { tamburo(120, 60, .26, .55); tamburo(92, 44, .4, .6, .19); }, mina: () => { soffio(3200, 90, .6, .6); tamburo(120, 32, .5, .7); },
  raffica: () => { for (let i = 0; i < 6; i++) { soffio(5200, 600, .06, .3, i * .052); tamburo(230, 88, .05, .26, i * .052); } }, raggi: () => { for (let i = 0; i < 6; i++) soffio(6400, 1500, .1, .5, i * .052, 'bandpass'); }, lancio: () => soffio(900, 2600, .3, .7, 0, 'bandpass'), boato: () => { tamburo(130, 30, .62, .95); soffio(3400, 80, .75, .7); soffio(700, 60, 1., .4, .05); }, fiamma: () => { soffio(700, 2100, .3, .85, 0, 'bandpass'); soffio(2100, 380, .5, .8, .22, 'bandpass'); }, lama: () => { soffio(2600, 7800, .13, .8, 0, 'bandpass'); soffio(3000, 8600, .12, .7, .11, 'bandpass'); tamburo(210, 90, .06, .32, .13); },
  punto: () => { legno(523.3, .26); legno(659.3, .28, .1); }, ascesa: () => { tamburo(60, 130, .9, .4); for (let i = 0; i < 4; i++) legno([261.6, 329.6, 392, 523.3][i], .2, .12 * i + .2); }, no: () => { tamburo(140, 110, .07, .4); tamburo(120, 95, .08, .4, .1); },
  turno: () => { legno(392, .24); legno(587.3, .3, .13); }, round: () => { tamburo(95, 52, .3, .5); tamburo(95, 52, .22, .3, .17); tamburo(110, 50, .45, .6, .28); },
  vittoria: () => { [[261.6, 0], [329.6, .13], [392, .26], [523.3, .42], [659.3, .42]].forEach(([n, d]) => legno(n, .3, d)); tamburo(90, 45, .6, .6, .42); }, fine: () => { legno(293.7, .26); legno(233.1, .28, .22); tamburo(80, 40, .7, .5, .22); } };

// suona per nome. A scheda nascosta si sente solo che tocca a me
export function suona(n, x) { if (!livello || !cx || cx.state !== 'running' || document.hidden && n !== 'turno' && n !== 'vittoria' && n !== 'fine') return; const ora = performance.now(); if (ora - (ultimo[n] || 0) < 45) return; ultimo[n] = ora; try { SUONI[n]?.(x); } catch { } }
// per le prove: suona e misura il picco dell'uscita in un secondo
export async function misura(n) { if (!cx) return 'spento'; const a = cx.createAnalyser(); a.fftSize = 2048; uscita.connect(a); const v = new Float32Array(2048); ultimo[n] = 0; suona(n, 2); let p = 0; for (let i = 0; i < 24; i++) { await new Promise(r => setTimeout(r, 40)); a.getFloatTimeDomainData(v); for (const x of v) p = Math.max(p, Math.abs(x)); } uscita.disconnect(a); return +p.toFixed(3); }
