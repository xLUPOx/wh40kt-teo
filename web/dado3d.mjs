// I dadi veri: solidi disegnati su una tela, illuminati da in alto a sinistra come le tessere. Aspettano fermi; al click rotolano, rimbalzano e si fermano
// sul numero che ha deciso il programma. Un d10 e' un trapezoedro: due punte e dieci facce ad aquilone; il Fate Die e' un cubo smussato.
const { cos, sin, PI, sqrt, abs, min, max, random } = Math;
const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], croce = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], meno = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], uno = a => { const l = sqrt(punto(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, media = P => [0, 1, 2].map(i => P.reduce((s, p) => s + p[i], 0) / P.length);
export const per = (A, B) => [0, 1, 2].map(i => [0, 1, 2].map(j => A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j])), va = (A, p) => [punto(A[0], p), punto(A[1], p), punto(A[2], p)];
const giro = ([x, y, z], t) => { const c = cos(t), s = sin(t), k = 1 - c; return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]]; };
const LUCE = uno([-.5, .62, .66]), OCCHIO = giro([1, 0, 0], -.36);      // si guarda il tavolo da seduti, non a piombo

// --- i due solidi: facce con centro, normale e verso l'alto della scritta
function trapezoedro() {
  const c = 1 * (1 - cos(PI / 5)) / (1 + cos(PI / 5)), E = j => [cos(j * PI / 5), sin(j * PI / 5), j % 2 ? -c : c], F = [];
  for (let k = 0; k < 5; k++) { F.push({ P: [[0, 0, 1], E(2 * k), E(2 * k + 1), E(2 * k + 2)] }); F.push({ P: [[0, 0, -1], E(2 * k + 1), E(2 * k + 2), E(2 * k + 3)].reverse() }); }
  const VAL = [1, 7, 3, 9, 5];
  for (const f of F) { const g = media(f.P); let n = uno(croce(meno(f.P[1], f.P[0]), meno(f.P[2], f.P[0]))); if (punto(n, g) < 0) n = n.map(x => -x); f.n = n; const punta = f.P.find(p => abs(p[2]) === 1), fondo = f.P.find(p => p !== punta && abs(p[2]) < .5 && Math.sign(p[2]) !== Math.sign(punta[2])); f.su = uno(meno(punta, fondo)); f.c = [0, 1, 2].map(i => fondo[i] * .6 + punta[i] * .4); f.alto = punta[2] > 0; }
  F.filter(f => f.alto).forEach((f, i) => { f.v = VAL[i]; const o = F.find(g => punto(g.n, f.n) < -.99); o.v = 9 - VAL[i]; });
  return F;
}
export const D10 = trapezoedro();
export const CUBO = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]].map((n, i) => { const su = abs(n[2]) ? [0, 1, 0] : [0, 0, 1], de = croce(su, n); const q = (a, b) => [0, 1, 2].map(k => n[k] * .76 + de[k] * a * .76 + su[k] * b * .76); return { n, su, de, c: n.map(x => x * .76), P: [q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)], v: i >> 1 }; });

// l'orientamento che mostra la faccia f a chi guarda, con la scritta diritta e un filo di storto
export function posa(f, storto = 0) { const d = uno(croce(f.su, f.n)), M = [d, uno(croce(f.n, d)), f.n]; return per(OCCHIO, per(giro([0, 0, 1], storto), M)); }
export const faccia = (F, v) => F.find(f => f.v === v) || F[0];

// --- le icone del Fate Die, prese dai simboli delle carte
const icone = new Map(); const TINTA = { wrath: '#b3261e', strat: '#96650a', warp: '#6b3fa0' };
export function icona(id) { if (!icone.has(id)) { const s = document.getElementById(id); if (!s) return null; const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${s.getAttribute('viewBox')}" width="128" height="128" color="${TINTA[id]}" fill="currentColor">${s.innerHTML}</svg>`); icone.set(id, i); } return icone.get(id); }

const grigio = (r, g, b, k, a = 1) => `rgba(${min(255, r * k) | 0},${min(255, g * k) | 0},${min(255, b * k) | 0},${a})`, osso = k => { const t = min(1, max(0, (k - .6) / .46)), m = (a, b) => a + (b - a) * t | 0; return `rgb(${m(176, 254)},${m(158, 249)},${m(122, 236)})`; };
function sentiero(c, Q) { c.beginPath(); Q.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); }
function tondo(c, Q, r) { c.beginPath(); const n = Q.length; for (let i = 0; i < n; i++) { const a = Q[(i + n - 1) % n], b = Q[i], d = Q[(i + 1) % n], m = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k], u = m(b, a, r), w = m(b, d, r); i ? c.lineTo(u[0], u[1]) : c.moveTo(u[0], u[1]); c.quadraticCurveTo(b[0], b[1], w[0], w[1]); } c.closePath(); }
// un d10: x, y centro sulla tela, s raggio, M orientamento, scritte: funzione faccia -> testo, colore della cifra
export function disegnaD10(c, x, y, s, M, scritte, cifra = '#fff', chiaro = 1) {
  const F = D10.map(f => { const n = va(M, f.n); return { f, n }; }).filter(q => q.n[2] > .01);
  for (const { f, n } of F) {
    const Q = f.P.map(p => { const q = va(M, p); return [x + q[0] * s, y - q[1] * s]; }), l = max(0, punto(n, LUCE)), sp = max(0, 2 * punto(n, LUCE) * n[2] - LUCE[2]) ** 14, k = (.55 + l * 1.35) * chiaro, a = va(M, f.P.find(p => abs(p[2]) === 1)), b = va(M, f.c), g = c.createLinearGradient(x + a[0] * s, y - a[1] * s, x + b[0] * 1.6 * s - a[0] * .6 * s, y - b[1] * 1.6 * s + a[1] * .6 * s);
    g.addColorStop(0, grigio(46, 44, 52, k * 1.25 + sp * 1.6)); g.addColorStop(1, grigio(30, 29, 35, k * .92 + sp)); sentiero(c, Q); c.fillStyle = g; c.fill(); c.strokeStyle = grigio(30, 29, 35, k); c.lineWidth = .8; c.stroke();
    const t = scritte(f); if (t === '' || t == null) continue; const o = va(M, f.c), u = va(M, f.su), d = va(M, uno(croce(f.su, f.n))), z = s * .0225; c.save(); c.transform(d[0] * z, -d[1] * z, -u[0] * z, u[1] * z, x + o[0] * s, y - o[1] * s); c.fillStyle = cifra; c.globalAlpha *= min(1, max(0, (n[2] - .12) * 3)); c.font = `${t === '?' ? 27 : 29}px "Saira Stencil One", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, 2); if (t === '6' || t === '9') c.fillRect(-7, 14, 14, 2.4); c.restore();
  }
  // gli spigoli prendono luce
  c.lineJoin = 'round'; c.lineCap = 'round'; for (const { f, n } of F) for (let i = 0; i < 4; i++) { const p = va(M, f.P[i]), q = va(M, f.P[(i + 1) % 4]), m = uno([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]), l = max(0, punto(m, LUCE)); c.strokeStyle = `rgba(240,232,214,${.1 + l * .5})`; c.lineWidth = s * .03; c.beginPath(); c.moveTo(x + p[0] * s, y - p[1] * s); c.lineTo(x + q[0] * s, y - q[1] * s); c.stroke(); void n; }
}
// il Fate Die: cubo color osso, spigoli smussati, un simbolo per faccia
const SEGNI = ['wrath', 'strat', 'warp'];
export function disegnaFate(c, x, y, s, M, scritte) {
  const V = []; for (const a of [-1, 1]) for (const b of [-1, 1]) for (const d of [-1, 1]) V.push(va(M, [a * .82, b * .82, d * .82])); const H = guscio(V.map(q => [x + q[0] * s, y - q[1] * s])); tondo(c, H, .3); c.fillStyle = '#b9ab90'; c.fill();
  for (const f of CUBO) {
    const n = va(M, f.n); if (n[2] < .02) continue; const Q = f.P.map(p => { const q = va(M, p), k = 1.06; return [x + q[0] * s * k, y - q[1] * s * k]; }), l = max(0, punto(n, LUCE)), k = .62 + l * .46; tondo(c, Q, .2); const g = c.createLinearGradient(Q[3][0], Q[3][1], Q[1][0], Q[1][1]); g.addColorStop(0, osso(k * 1.04)); g.addColorStop(1, osso(k * .95)); c.fillStyle = g; c.fill(); c.strokeStyle = `rgba(255,255,255,${.25 + l * .6})`; c.lineWidth = s * .028; c.stroke();
    const t = scritte(f); if (t == null) continue; const o = va(M, f.c), u = va(M, f.su), d = va(M, f.de), z = s * .011; c.save(); c.transform(d[0] * z, -d[1] * z, -u[0] * z, u[1] * z, x + o[0] * s * 1.06, y - o[1] * s * 1.06); if (t === '?') { c.fillStyle = '#8d816c'; c.font = '74px "Saira Stencil One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 6); } else { const i = icona(SEGNI[t]); if (i?.complete && i.naturalWidth) { c.globalAlpha *= min(1, k); c.drawImage(i, -47, -47, 94, 94); } } c.restore();
  }
}
function guscio(P) { const S = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]), z = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), mezzo = L => { const r = []; for (const p of L) { while (r.length > 1 && z(r[r.length - 2], r[r.length - 1], p) <= 0) r.pop(); r.push(p); } r.pop(); return r; }; return [...mezzo(S), ...mezzo(S.reverse())]; }

// --- la tela sopra il vassoio: segue i posti lasciati nella pagina, sborda per far entrare i dadi da fuori
const M_ = 90;                                                             // quanto sborda
export class TelaDadi {
  constructor(vas, posti, tipo = 'd10') { this.v = vas; this.posti = posti; this.tipo = tipo; this.t = document.createElement('canvas'); this.t.className = 'tela-dadi'; vas.append(this.t); this.c = this.t.getContext('2d'); this.vivo = true; this.stato = posti.map(() => ({ v: null, storto: (random() - .5) * .34 })); this.disegna(); if (tipo === 'fate') for (const i of SEGNI.map(icona)) i && !i.complete && i.addEventListener('load', () => this.fermo && this.disegna()); document.fonts?.ready?.then(() => this.fermo && this.disegna()); this.ro = globalThis.ResizeObserver ? new ResizeObserver(() => this.fermo && this.disegna()) : null; this.ro?.observe(vas); }
  via() { this.vivo = false; this.ro?.disconnect(); this.t.remove(); }
  luoghi() { const r = this.v.getBoundingClientRect(), k = r.width / (this.v.offsetWidth || 1) || 1; return this.posti.map(p => { const q = p.getBoundingClientRect(); return { x: (q.left + q.width / 2 - r.left) / k + M_, y: (q.top + q.height / 2 - r.top) / k + M_, s: q.width / k * .5 }; }); }
  pulisci() { const w = this.v.offsetWidth + M_ * 2, h = this.v.offsetHeight + M_ * 2, d = min(2.5, globalThis.devicePixelRatio || 1); if (this.t.width !== (w * d | 0) || this.t.height !== (h * d | 0)) { this.t.width = w * d; this.t.height = h * d; this.t.style.cssText = `left:${-M_}px;top:${-M_}px;width:${w}px;height:${h}px`; } this.c.setTransform(d, 0, 0, d, 0, 0); this.c.clearRect(0, 0, w, h); }
  // un dado alla quota z (in pixel): l'ombra resta sul tavolo e si allarga
  uno(L, z, M, st) { const c = this.c, f = this.tipo === 'fate', s = L.s * (f ? .8 : 1) * (1 + z / 900); c.save(); c.globalAlpha = st.spento ? .55 : 1; const R = L.s * (1.12 + z / 150), g = c.createRadialGradient(0, 0, R * .3, 0, 0, R); g.addColorStop(0, `rgba(30,18,6,${.62 / (1 + z / 40)})`); g.addColorStop(.7, `rgba(30,18,6,${.24 / (1 + z / 40)})`); g.addColorStop(1, 'rgba(30,18,6,0)'); c.save(); c.translate(L.x + L.s * .12 + z * .5, L.y + L.s * .3 + z * .62); c.scale(1, .78); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, 2 * PI); c.fill(); c.restore(); if (st.alone) { const q = c.createRadialGradient(L.x, L.y, L.s * .5, L.x, L.y, L.s * (1.3 + st.alone * .25)); q.addColorStop(0, `rgba(255,196,60,${.75 * st.alone})`); q.addColorStop(1, 'rgba(255,196,60,0)'); c.fillStyle = q; c.beginPath(); c.arc(L.x, L.y, L.s * 1.7, 0, 2 * PI); c.fill(); } const muto = st.v == null && !st.gira; if (f) disegnaFate(c, L.x, L.y - z, s, M, q => muto ? (q === this.sopra ? '?' : null) : q.v); else disegnaD10(c, L.x, L.y - z, s, M, q => muto ? (q === D10[0] ? '?' : '') : String(q.v), st.alone ? '#ffd45e' : '#fff', (st.alone ? 1.12 : 1) * (document.documentElement.dataset.modo === 'scuro' ? 1.4 : 1)); c.restore(); }
  disegna() { if (!this.vivo) return; this.fermo = true; this.pulisci(); const F = this.tipo === 'fate' ? CUBO : D10; this.sopra = F[0]; this.luoghi().forEach((L, i) => { const st = this.stato[i], f = st.v == null ? F[0] : faccia(F, this.tipo === 'fate' ? st.v : st.v % 10); this.uno(L, 0, posa(f, st.storto), st); }); }
  // il lancio: val = i numeri usciti; quali = indici dei dadi che si muovono. ms gia' con la velocita' scelta; saltato() dice se fermarsi subito; tocca(i) a ogni primo rimbalzo
  lancia(val, { ms = 950, da = 1, quali = null, saltato = () => false, tocca = () => { } } = {}) {
    const F = this.tipo === 'fate' ? CUBO : D10, mossi = quali || this.posti.map((_, i) => i), R = {}; this.fermo = false;
    for (const i of mossi) { const st = this.stato[i]; st.storto = (random() - .5) * .5; st.gira = true; const an = random() * .9 - .45, corsa = 150 + random() * 60; R[i] = { fine: posa(faccia(F, this.tipo === 'fate' ? val[i] : val[i] % 10), st.storto), dx: sin(an) * corsa + (random() - .5) * 40, dy: cos(an) * corsa * da, asse: uno([cos(an) * da, sin(an) + (random() - .5) * .5, (random() - .5) * .7]), giri: (2.2 + random() * 1.1) * 2 * PI * da, rit: random() * .1, detto: false }; }
    // quota: cade, poi tre rimbalzi sempre piu' bassi; il giro rallenta a ogni rimbalzo
    const T = [0, .4, .7, .88, 1], A = [0, 40, 14, 4], VEL = [1, .74, .42, .16], TOT = VEL.reduce((s, v, k) => s + v * (T[k + 1] - T[k]), 0);
    return new Promise(fatto => { const t0 = performance.now(); let chiuso = false; const passo = ora => {
      if (chiuso) return; if (!this.vivo) { chiuso = true; return fatto(); } const p = saltato() ? 9 : (ora - t0) / ms; let finito = true; this.pulisci(); const Ls = this.luoghi(), ord = Ls.map((L, i) => i).sort((a, b) => (Ls[a].y + (R[a] ? 1 : 0)) - (Ls[b].y + (R[b] ? 1 : 0)));
      for (const i of ord) { const L = Ls[i], st = this.stato[i], r = R[i]; if (!r) { const f = st.v == null ? F[0] : faccia(F, this.tipo === 'fate' ? st.v : st.v % 10); this.uno(L, 0, posa(f, st.storto), st); continue; }
        const t = max(0, min(1, (p - r.rit) / .9)); if (t < 1) finito = false; let k = 0; while (k < 3 && t >= T[k + 1]) k++; const u = (t - T[k]) / (T[k + 1] - T[k]), z = k ? 4 * A[k] * u * (1 - u) : 74 * (1 - u * u); if (k && !r.detto) { r.detto = true; tocca(i); } let fat = 0; for (let j = 0; j < k; j++) fat += VEL[j] * (T[j + 1] - T[j]); fat = (fat + VEL[k] * (t - T[k])) / TOT; const e = 1 - (1 - t) ** 2.4, M = t >= 1 ? r.fine : per(giro(r.asse, r.giri * (1 - fat)), r.fine); this.uno({ x: L.x + r.dx * (1 - e), y: L.y + r.dy * (1 - e), s: L.s }, z, M, st); }
      if (finito) { for (const i of mossi) { this.stato[i].v = val[i]; this.stato[i].gira = false; } chiuso = true; this.disegna(); fatto(); } else requestAnimationFrame(passo); }; requestAnimationFrame(passo); setTimeout(() => passo(performance.now() + 9 * ms), ms * 1.15 + 350); });
  }
  // dopo: chi ha colpito si accende, gli altri si spengono
  esito(bene, saltato = () => false) { return new Promise(fatto => { const t0 = performance.now(); setTimeout(() => passo(t0 + 999), 600); const passo = ora => { if (!this.vivo) return fatto(); const t = saltato() ? 1 : min(1, (ora - t0) / 260); this.stato.forEach((s, i) => { s.alone = bene[i] ? t * (1.5 - .5 * t) : 0; s.spento = !bene[i] && t > .4; }); this.disegna(); if (t < 1) requestAnimationFrame(passo); else fatto(); }; requestAnimationFrame(passo); }); }
}
