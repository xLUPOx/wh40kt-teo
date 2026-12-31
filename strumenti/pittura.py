#!/usr/bin/env python3
# Gli attrezzi del pittore: una mappa intera e' un quadro solo, visto dall'alto. Ogni cosa ha un'altezza e un colore; poi arrivano
# la luce (da in alto a sinistra), le ombre lunghe, le pennellate che seguono le forme e l'inchiostro. Tutto nasce da rumore e geometria.
import math
import numpy as np, cv2
from numba import njit
F = np.float32; T = 512                      # lato di una tessera mentre si dipinge
PI = math.pi

def hx(c):
    if not isinstance(c, str): return np.asarray(c, F)
    c = c.lstrip('#'); return np.array([int(c[i:i + 2], 16) for i in (0, 2, 4)], F) / 255
def liscio(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def cop(d, s=1.4): return np.clip(.5 - d / s, 0, 1)                       # quanto e' dentro una forma (d < 0) con il bordo sfumato
def sd_rett(u, v, a, b, r=0.): p, q = np.abs(u) - (a - r), np.abs(v) - (b - r); return np.hypot(np.maximum(p, 0), np.maximum(q, 0)) + np.minimum(np.maximum(p, q), 0) - r

@njit(cache=True)
def _dado(i, j, s):
    n = (i * 374761393 + j * 668265263 + s * 974634777) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffffff) / 16777216.
@njit(cache=True)
def tiri(A, B, s):                            # un numero a caso per ogni cella (A, B)
    o = np.empty(A.shape, np.float32); a, b, r = A.ravel(), B.ravel(), o.ravel()
    for k in range(a.size): r[k] = _dado(int(math.floor(a[k])), int(math.floor(b[k])), s)
    return o
@njit(cache=True)
def _corsi(U, V, s, sfalsa, asp):             # muratura a corsi: caso della pietra, distanza dalla fuga
    K = np.empty(U.shape, np.float32); D = np.empty(U.shape, np.float32); u, v, k, d = U.ravel(), V.ravel(), K.ravel(), D.ravel()
    for i in range(u.size):
        iv = math.floor(v[i]); fv = v[i] - iv; o = (iv % 2) * .5 * sfalsa + _dado(int(iv), 7, s) * .35 * sfalsa; uu = u[i] + o; iu = math.floor(uu); fu = uu - iu
        k[i] = _dado(int(iu), int(iv), s); d[i] = min(min(fu, 1 - fu) * asp, min(fv, 1 - fv))
    return K, D
@njit(cache=True)
def _celle(U, V, s, disordine):               # Voronoi: le due distanze, il caso della cella, lo scarto dal suo centro
    n = U.size; sh = U.shape; A = np.empty(sh, np.float32); B = np.empty(sh, np.float32); K = np.empty(sh, np.float32); P = np.empty(sh, np.float32); Q = np.empty(sh, np.float32)
    u, v, a, b, k, p, q = U.ravel(), V.ravel(), A.ravel(), B.ravel(), K.ravel(), P.ravel(), Q.ravel()
    for i in range(n):
        x, y = u[i], v[i]; ix, iy = int(math.floor(x)), int(math.floor(y)); d1 = d2 = 9.; w = 0.; ox = oy = 0.
        for dy in range(-1, 2):
            for dx in range(-1, 2):
                cx = ix + dx + .5 + (_dado(ix + dx, iy + dy, s) - .5) * disordine - x; cy = iy + dy + .5 + (_dado(ix + dx, iy + dy, s + 91) - .5) * disordine - y; d = cx * cx + cy * cy
                if d < d1: d2 = d1; d1 = d; w = _dado(ix + dx, iy + dy, s + 17); ox, oy = -cx, -cy
                elif d < d2: d2 = d
        a[i] = math.sqrt(d1); b[i] = math.sqrt(d2); k[i] = w; p[i] = ox; q[i] = oy
    return A, B, K, P, Q
@njit(cache=True)
def _lungo(h, w, P, R):                       # distanza (con il lato) da una linea e strada fatta lungo la linea
    D = np.full((h, w), 1e6, np.float32); A = np.zeros((h, w), np.float32); s0 = 0.
    for i in range(len(P) - 1):
        ax, ay = P[i]; bx, by = P[i + 1]; dx, dy = bx - ax, by - ay; l = math.hypot(dx, dy)
        if l < 1e-6: continue
        for y in range(max(0, int(min(ay, by) - R)), min(h, int(max(ay, by) + R) + 2)):
            for x in range(max(0, int(min(ax, bx) - R)), min(w, int(max(ax, bx) + R) + 2)):
                t = ((x - ax) * dx + (y - ay) * dy) / (l * l); t = 0. if t < 0 else 1. if t > 1 else t; ex, ey = x - ax - t * dx, y - ay - t * dy; d = math.sqrt(ex * ex + ey * ey)
                if d < abs(D[y, x]): D[y, x] = d if dx * (y - ay) - dy * (x - ax) >= 0 else -d; A[y, x] = s0 + t * l
        s0 += l
    return D, A
@njit(cache=True, fastmath=True)
def _ombra(H, px, py, salita, morbida, n):
    h, w = H.shape; O = np.zeros((h, w), np.float32)
    for y in range(h):
        for x in range(w):
            b = H[y, x]; o = 0.
            for k in range(1, n):
                t = k * 1.4 if k < 20 else 28 + (k - 20) * 3.; i, j = int(y - py * t + .5), int(x - px * t + .5)
                if i < 0 or j < 0 or i >= h or j >= w: break
                d = H[i, j] - b - t * salita
                if d > 0:
                    q = d / (1. + t * morbida)
                    if q > o: o = q
                    if o >= 1: break
            O[y, x] = min(1., o)
    return O
@njit(cache=True, fastmath=True)
def _cavo(H):                                 # quanta luce del cielo arriva: guarda l'orizzonte in otto direzioni
    h, w = H.shape; O = np.empty((h, w), np.float32); R = (2., 5., 10., 18., 30.); DX = (1., .7071, 0., -.7071, -1., -.7071, 0., .7071); DY = (0., .7071, 1., .7071, 0., -.7071, -1., -.7071)
    for y in range(h):
        for x in range(w):
            b = H[y, x]; s = 0.
            for d in range(8):
                m = 0.
                for r in R:
                    i, j = int(y + DY[d] * r), int(x + DX[d] * r); i = 0 if i < 0 else h - 1 if i >= h else i; j = 0 if j < 0 else w - 1 if j >= w else j; v = (H[i, j] - b) / r
                    if v > m: m = v
                s += m / math.sqrt(1 + m * m)
            O[y, x] = 1 - s / 8
    return O
@njit(cache=True, fastmath=True)
def _pennello(C, FI, AN, R):                  # Kuwahara anisotropo: otto spicchi di un'ellisse girata come la forma, vince il piu' uniforme
    h, w, _ = C.shape; O = np.empty((h, w, 3), np.float32); zeta = 2. / R; eta = (zeta + math.cos(.58)) / math.sin(.58) ** 2; W = np.zeros(8, np.float32); M = np.zeros((8, 4), np.float32); S = np.zeros((8, 3), np.float32); r2 = .70710678
    for y in range(h):
        for x in range(w):
            a = R * min(2., 1 + AN[y, x]); b = R / (1 + AN[y, x]); c, s = math.cos(FI[y, x]), math.sin(FI[y, x]); X = int(math.sqrt(a * a * c * c + b * b * s * s)); Y = int(math.sqrt(a * a * s * s + b * b * c * c)); M[:] = 0; S[:] = 0
            for j in range(-Y, Y + 1, 1):
                for i in range(-X, X + 1, 1):
                    vx = (c * i + s * j) * .5 / a; vy = (-s * i + c * j) * .5 / b; dd = vx * vx + vy * vy
                    if dd > .25: continue
                    yy = y + j; xx = x + i; yy = 0 if yy < 0 else h - 1 if yy >= h else yy; xx = 0 if xx < 0 else w - 1 if xx >= w else xx
                    q = zeta - eta * vx * vx; p = zeta - eta * vy * vy
                    z = max(0., vy + q); W[0] = z * z; z = max(0., -vx + p); W[2] = z * z; z = max(0., -vy + q); W[4] = z * z; z = max(0., vx + p); W[6] = z * z
                    ux = r2 * (vx - vy); uy = r2 * (vx + vy); q = zeta - eta * ux * ux; p = zeta - eta * uy * uy
                    z = max(0., uy + q); W[1] = z * z; z = max(0., -ux + p); W[3] = z * z; z = max(0., -uy + q); W[5] = z * z; z = max(0., ux + p); W[7] = z * z
                    tot = W[0] + W[1] + W[2] + W[3] + W[4] + W[5] + W[6] + W[7]
                    if tot <= 0: continue
                    g = math.exp(-3.125 * dd) / tot; r_, g_, b_ = C[yy, xx, 0], C[yy, xx, 1], C[yy, xx, 2]
                    for k in range(8):
                        if W[k] > 0: f = W[k] * g; M[k, 0] += r_ * f; M[k, 1] += g_ * f; M[k, 2] += b_ * f; M[k, 3] += f; S[k, 0] += r_ * r_ * f; S[k, 1] += g_ * g_ * f; S[k, 2] += b_ * b_ * f
            o0 = o1 = o2 = ow = 0.
            for k in range(8):
                f = M[k, 3]
                if f <= 0: continue
                m0, m1, m2 = M[k, 0] / f, M[k, 1] / f, M[k, 2] / f; v = abs(S[k, 0] / f - m0 * m0) + abs(S[k, 1] / f - m1 * m1) + abs(S[k, 2] / f - m2 * m2); q = 6000. * v; q = q * q; f = 1. / (1. + q * q); o0 += m0 * f; o1 += m1 * f; o2 += m2 * f; ow += f
            if ow > 0: O[y, x, 0] = o0 / ow; O[y, x, 1] = o1 / ow; O[y, x, 2] = o2 / ow
            else: O[y, x] = C[y, x]
    return O
@njit(cache=True, fastmath=True)
def _scia(N, VX, VY, L):                      # setole: il rumore strisciato lungo la direzione del pennello
    h, w = N.shape; O = np.empty((h, w), np.float32)
    for y in range(h):
        for x in range(w):
            s = N[y, x]; n = 1
            for g in (1., -1.):
                px, py, vx, vy = float(x), float(y), VX[y, x] * g, VY[y, x] * g
                for _ in range(L):
                    px += vx; py += vy; i, j = int(py + .5), int(px + .5)
                    if i < 0 or j < 0 or i >= h or j >= w: break
                    s += N[i, j]; n += 1; a, b = VX[i, j], VY[i, j]
                    if a * vx + b * vy < 0: a, b = -a, -b
                    vx, vy = a, b
            O[y, x] = s / n
    return O

def curva(P, passo=9.):                       # linea morbida che passa per i punti
    P = [np.array(p, float) for p in P]; Q = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; o = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1:i + 3]; n = max(2, int(np.hypot(*(c - b)) / passo))
        for t in np.arange(n) / n: o.append(.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3))
    return np.array(o + [P[-1]])

class Quadro:
    def __init__(q, w, h, seme, ox=0, oy=0):
        q.w, q.h, q.ox, q.oy, q.seme = w, h, ox, oy, seme; q.r = np.random.default_rng(seme); q.Y, q.X = np.mgrid[oy:oy + h, ox:ox + w].astype(F)
        q.H = np.zeros((h, w), F); q.C = np.zeros((h, w, 3), F); q.ink = np.zeros((h, w), F); q.luc = np.zeros((h, w), F); q.emi = np.zeros((h, w, 3), F); q.velo = np.zeros((h, w), F); q.velo_c = hx('#c9bfae'); q._s = 0
        q.n1, q.n2, q.n3 = q.rum(420, 5), q.rum(130, 4), q.rum(24, 3)
    def seme2(q): q._s += 1; return q.seme * 131 + q._s
    def rum(q, scala, ott=4, giu=.5, allunga=(1, 1), f=None):      # rumore a nuvole fra 0 e 1, media .5
        h, w = (q.h, q.w) if f is None else (f[0].stop - f[0].start, f[1].stop - f[1].start); r = np.random.default_rng(q.seme2()); o = np.zeros((h, w), F); a = 1.
        for k in range(ott):
            sx, sy = scala * allunga[0] / 2 ** k, scala * allunga[1] / 2 ** k; gw, gh = int(w / sx) + 4, int(h / sy) + 4; g = r.random((gh, gw)).astype(F); M = F([[1 / sx, 0, 1 + r.random()], [0, 1 / sy, 1 + r.random()]]); o += a * cv2.warpAffine(g, M, (w, h), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REFLECT); a *= giu
        if f is None: m, d = o.mean(), o.std() + 1e-6
        else: t = sum(giu ** k for k in range(ott)); m = t * .5; d = .23 * math.sqrt(sum(giu ** (2 * k) for k in range(ott)))
        return np.clip(.5 + (o - m) / d * .2, 0, 1)
    def fin(q, x, y, R, R2=None):                                  # la finestra attorno a un punto
        R2 = R if R2 is None else R2; x0, y0, x1, y1 = max(0, int(x - q.ox - R)), max(0, int(y - q.oy - R2)), min(q.w, int(x - q.ox + R) + 2), min(q.h, int(y - q.oy + R2) + 2); return None if x1 - x0 < 2 or y1 - y0 < 2 else (slice(y0, y1), slice(x0, x1))
    def loc(q, f, x, y, a=0.): c, s = math.cos(a), math.sin(a); X, Y = q.X[f] - x, q.Y[f] - y; return X * c + Y * s, -X * s + Y * c
    def lungo(q, P, R): P = np.asarray(P, float); f = q.fin((P[:, 0].min() + P[:, 0].max()) / 2, (P[:, 1].min() + P[:, 1].max()) / 2, (P[:, 0].max() - P[:, 0].min()) / 2 + R + 2, (P[:, 1].max() - P[:, 1].min()) / 2 + R + 2); return (None, None, None) if f is None else (f, *_lungo(f[0].stop - f[0].start, f[1].stop - f[1].start, P - [q.ox + f[1].start, q.oy + f[0].start], R))
    def quota(q, x, y, R=6): f = q.fin(x, y, R); return 0. if f is None else float(np.median(q.H[f]))
    def alza(q, f, m, h): q.H[f] = q.H[f] * (1 - m) + h * m
    def tinta(q, f, m, c):
        c = hx(c) if isinstance(c, (str, tuple, list)) else c; m = np.asarray(m, F)[..., None]; q.C[f] = q.C[f] * (1 - m) + c * m
    def scala(q, f, k): q.C[f] = q.C[f] * np.asarray(k, F)[..., None]
    def segno(q, f, m): q.ink[f] = np.maximum(q.ink[f], m)
    TUTTO = (slice(None), slice(None))

    # ------------------------------------------------------------------ terreni, su tutta la tela
    def terra(q, scura, media, chiara, ril=9.):
        t = np.clip(q.n1 * .62 + q.n2 * .38, 0, 1); a, b, c = hx(scura), hx(media), hx(chiara); q.C[:] = np.where((t < .5)[..., None], a + (b - a) * (t * 2)[..., None], b + (c - b) * (t * 2 - 1)[..., None]); q.C *= (1 + (q.n3 - .5) * .2)[..., None]; q.H += q.n1 * ril + q.n2 * ril * .5 + q.n3 * 1.6
    def lastre(q, passo, ang, c, m=1., fuga=.6, var=.3, sconnesse=2.6, U=None, V=None, f=None, sfalsa=1., asp=1.45, sterro=None):      # pietre a corsi, alcune affondate
        f = f or q.TUTTO; ca, sa = math.cos(ang), math.sin(ang); X, Y = q.X[f], q.Y[f]; w = (q.n2[f] - .5) * passo * .22
        if U is None: U, V = (X * ca + Y * sa) / (passo * asp) + w / passo, (-X * sa + Y * ca) / passo + w / passo
        k, d = _corsi(U.astype(F), V.astype(F), q.seme2(), sfalsa, asp); d = d * passo; vivo = np.clip(np.asarray(m, F) * (1. if sterro is None else liscio(sterro - .06, sterro + .06, q.n2[f] * .6 + k * .4)), 0, 1); c = hx(c) if isinstance(c, (str, tuple, list)) else c
        bordo = liscio(.6, 4.2, d + (q.n3[f] - .5) * 3); q.tinta(f, vivo * .88, c * (1 + (k - .5) * var)[..., None]); q.H[f] = q.H[f] * (1 - vivo * .72) + vivo * (1.5 + k * sconnesse + bordo * 2.4); q.C[f] *= (1 - (1 - bordo) * fuga * .55 * vivo)[..., None]; q.segno(f, np.clip(1.6 - d, 0, 1) * vivo * fuga * .45); return k, d
    def selciato(q, passo, c, m=1., fuga=.6, var=.34, f=None):      # sassi tondeggianti
        f = f or q.TUTTO; a, b, k, _, _ = _celle(q.X[f] / passo, q.Y[f] / passo, q.seme2(), .8); d = (b - a) * passo * .5; t = liscio(.4, passo * .22, d); m = np.asarray(m, F); q.tinta(f, m * .85, hx(c) * (1 + (k - .5) * var)[..., None]); q.H[f] = q.H[f] * (1 - m * .6) + m * (1 + t * 3.4 + k * 1.4); q.C[f] *= (1 - (1 - t) * fuga * .5 * m)[..., None]
    def cemento(q, passo, ang, c, m=1., f=None, var=.14):           # grandi lastre gettate: giunti dritti, macchie, crepe
        f = f or q.TUTTO; ca, sa = math.cos(ang), math.sin(ang); X, Y = q.X[f], q.Y[f]; u, v = (X * ca + Y * sa) / passo, (-X * sa + Y * ca) / passo; k = tiri(u.astype(F), v.astype(F), q.seme2()); d = np.minimum(np.abs((u + .5) % 1 - .5), np.abs((v + .5) % 1 - .5)) * passo; m = np.asarray(m, F); q.tinta(f, m * .9, hx(c) * (1 + (k - .5) * var + (q.n2[f] - .5) * .26 + (q.n3[f] - .5) * .08)[..., None]); g = np.clip(2.2 - d, 0, 1); q.H[f] = q.H[f] * (1 - m * .85) + m * (2 + k * 1.4 - g * 2.4); q.segno(f, g * .5 * m); mac = liscio(.62, .8, q.rum(90, 4)[f]); q.C[f] *= (1 - mac * .2 * m)[..., None]
    def piastre(q, passo, ang, c, m=1., f=None, var=.24, chiodi=True):  # ponti di metallo
        f = f or q.TUTTO; ca, sa = math.cos(ang), math.sin(ang); X, Y = q.X[f], q.Y[f]; pu, pv = passo * 1.5, passo; u, v = X * ca + Y * sa, -X * sa + Y * ca; iv = np.floor(v / pv); u = u + (iv % 2) * pu * .5; fu, fv = u % pu, v % pv; du, dv = np.minimum(fu, pu - fu), np.minimum(fv, pv - fv); d = np.minimum(du, dv); k = tiri((u / pu).astype(F), iv.astype(F), q.seme2()); m = np.asarray(m, F); graf = q.rum(26, 3, .6, (3.4, .3))[f]
        q.tinta(f, m * .92, hx(c) * (1 + (k - .5) * var + (q.n2[f] - .5) * .3 + (graf - .5) * .1)[..., None]); g = np.clip(2.4 - d, 0, 1); q.H[f] = q.H[f] * (1 - m * .9) + m * (2 + k * 2.2 - g * 2.6); q.segno(f, g * .6 * m); q.luc[f] = np.maximum(q.luc[f], .3 * m)
        if chiodi: r = np.hypot((du if False else np.where(du < pu, du, 0)) - 8, (fv % 22) - 11); r2 = np.hypot((fu % 22) - 11, dv - 8); b = np.maximum(np.clip(2.4 - r, 0, 1), np.clip(2.4 - r2, 0, 1)); q.H[f] += b * 1.8 * m
        rug = liscio(.6, .82, q.rum(70, 5, .62)[f]) * m; q.tinta(f, rug * .5, '#7a4a2c')
    def ghiaia(q, col, quanta=1., dove=None, hi=4.2):
        d = liscio(.42, .66, q.rum(150, 4)) + .12
        if dove is not None: d = d * dove
        q.pietre(d, int(q.w * q.h / 1500 * quanta), 1.1, hi, col); g = q.rum(7, 2, .6); q.C *= (1 + (g - .5) * .16)[..., None]; q.H += (g - .5) * 1.5
    def dune(q, passo, ang, forza=3., m=1.): ca, sa = math.cos(ang), math.sin(ang); w = q.X * ca + q.Y * sa + (q.n2 - .5) * passo * 5.; t = (w / passo) % 1; o = np.where(t < .7, t / .7, (1 - t) / .3); q.H += o * forza * m * liscio(.25, .6, q.n1); q.C *= (1 + (o - .5) * .1 * m)[..., None]
    def acqua(q, m, prof, chiaro, liv=-7., onde=1., olio=0., riva=True):   # m: maschera 0..1; piu' scura lontano dalla riva
        b = (m > .5).astype(np.uint8); d = cv2.distanceTransform(b, cv2.DIST_L2, 5); k = 1 - np.exp(-d / 26.)
        if riva: v = np.clip(cv2.GaussianBlur(m, (0, 0), 7) * 2.1, 0, 1) * (1 - m); q.C *= (1 - v * .45)[..., None]; q.H -= v * 3
        u = q.rum(34, 3, .5, (2.2, .7)); c = hx(chiaro) * (1 - k)[..., None] + hx(prof) * k[..., None]; c = c * (1 + (u - .5) * .22 * onde)[..., None]
        if olio: t = q.rum(110, 4) * 9 + q.n2 * 3; ir = np.stack([.5 + .5 * np.sin(t + p) for p in (0, 2.1, 4.2)], -1); a = (liscio(.5, .74, q.rum(150, 4)) * olio)[..., None]; c = c * (1 - a) + (c * .8 + ir * .1) * a
        q.H = q.H * (1 - m) + (liv + (u - .5) * 1.4 * onde) * m; q.C = q.C * (1 - m)[..., None] + c * m[..., None]; q.luc = np.maximum(q.luc * (1 - m), m * .9); q.ink *= (1 - m); q.segno(q.TUTTO, np.exp(-((d - 1.5) / 1.6) ** 2) * b * .5); s = np.exp(-((d - 5 - u * 5) / 1.5) ** 2) * b; q.C += (s * .11 * onde)[..., None]
    def neve(q, quanto=.5):
        base = cv2.GaussianBlur(q.H, (0, 0), 9); riparo = np.clip((base - q.H) / 9 + .35, 0, 1); gx, gy = cv2.Sobel(q.H, cv2.CV_32F, 1, 0, ksize=3) / 8, cv2.Sobel(q.H, cv2.CV_32F, 0, 1, ksize=3) / 8; piano = np.exp(-(gx * gx + gy * gy) * .55); s = liscio(1 - quanto - .16, 1 - quanto + .14, q.rum(210, 5) * .62 + riparo * .4 + (q.n3 - .5) * .12) * piano; q.H += s * 4.5; q.C = q.C * (1 - s * .92)[..., None] + hx('#dfe4e8') * (s * .92 * (1 - (q.n3 - .5) * .1))[..., None]; q.ink *= (1 - s * .85); q.luc *= (1 - s)

    # ------------------------------------------------------------------ cose che si posano
    def pietre(q, dens, n, lo, hi, col, alte=1., f=None):           # macerie: poligoni inclinati, piu' fitti dove dens e' alta
        f = f or q.TUTTO; d = np.clip(np.asarray(dens, F), 0, 1).ravel(); tot = float(d.sum())
        if tot < 5 or n < 1: return
        r = q.r; oy, ox = f[0].start or 0, f[1].start or 0; w = (f[1].stop or q.w) - ox; cs = np.cumsum(d, dtype=np.float64); idx = np.searchsorted(cs, r.random(n) * cs[-1]); dim = lo + (hi - lo) * r.random(n) ** 2.8; col = [hx(c) for c in (col if isinstance(col, list) else [col])]
        for k in np.argsort(-dim):
            y, x = divmod(int(idx[k]), w); x += ox; y += oy; m = int(r.integers(4, 7)); a = np.sort(r.random(m)) * 2 * PI; R = dim[k] * (.72 + .5 * r.random(m)); P = np.stack([x + np.cos(a) * R, y + np.sin(a) * R * .9], 1); x0, y0 = np.maximum(P.min(0) - 2, 0).astype(int); x1, y1 = np.minimum(P.max(0) + 3, [q.w, q.h]).astype(int)
            if x1 - x0 < 2 or y1 - y0 < 2: continue
            z = np.zeros((y1 - y0, x1 - x0), np.uint8); cv2.fillPoly(z, [((P - [x0, y0]) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); z = z / F(255); g = (slice(y0, y1), slice(x0, x1)); xx, yy = np.arange(x0, x1) - x, (np.arange(y0, y1) - y)[:, None]; h = dim[k] * (.5 + .45 * r.random()) * alte; pend = 1 + (xx * r.normal(0, .55) + yy * r.normal(0, .55)) / (dim[k] * 2.6); base = float(q.H[min(y, q.h - 1), min(x, q.w - 1)]); c = col[int(r.integers(len(col)))]; q.H[g] = np.maximum(q.H[g], z * (base + h * pend) + (1 - z) * -99); q.C[g] = q.C[g] * (1 - z[..., None]) + c * (.8 + .42 * r.random()) * z[..., None]; q.ink[g] *= (1 - z); q.luc[g] *= (1 - z)
    def cratere(q, x, y, R, col='#2c2620', acqua=None, forza=1.):
        f = q.fin(x, y, R * 2.6)
        if f is None: return
        u, v = q.loc(f, x, y); a = np.arctan2(v, u); d = np.hypot(u, v) * (1 + (q.n3[f] - .5) * .22 + .05 * np.sin(a * 3 + x)) / R; q.H[f] += (np.where(d < 1, -(1 - d * d) * R * .3, 0) + np.exp(-((d - 1.1) / .17) ** 2) * R * .13) * forza; raggi = .5 + .5 * np.sin(a * 13 + np.sin(a * 5 + y) * 2.4); b = np.clip(np.exp(-(d / 1.3) ** 2.2) * .8 + np.exp(-(d / 1.95) ** 2) * raggi * .5, 0, 1); q.tinta(f, b * .72 * forza, col); q.ink[f] *= 1 - np.clip(b * 1.3, 0, 1)
        if acqua is not None: m = cop((d - .62) * R, 3); q.alza(f, m, float(q.H[f].min()) + 5); q.tinta(f, m * .92, acqua); q.luc[f] = np.maximum(q.luc[f], m * .9); q.segno(f, np.exp(-((d - .62) * R / 1.6) ** 2) * .5)
        else: q.pietre(np.exp(-((d - 1.12) / .2) ** 2), int(R * .5), 1.5, max(3, R * .11), '#6d6152', f=f)
    def bruciato(q, x, y, R, forza=.8, col='#1d1915'):
        f = q.fin(x, y, R * 1.7)
        if f is None: return
        u, v = q.loc(f, x, y); a = np.arctan2(v, u); d = np.hypot(u, v) / R * (1 + (q.n2[f] - .5) * .9 + .1 * np.sin(a * 9 + y)); q.tinta(f, np.exp(-(d / .8) ** 2.2) * forza, col)
    def crepa(q, x, y, L, a=None, larg=1.4):
        r = q.r; a = r.uniform(0, 2 * PI) if a is None else a; P = [(x, y)]
        while L > 0: a += r.normal(0, .42); p = r.uniform(7, 20); L -= p; P.append((P[-1][0] + math.cos(a) * p, P[-1][1] + math.sin(a) * p)); r.random() < .16 and larg > 1 and L > 26 and q.crepa(*P[-1], L * .5, a + r.choice([-1, 1]) * r.uniform(.5, 1), larg * .7)
        f, d, s = q.lungo(P, 6)
        if f is not None: m = cop(np.abs(d) - larg * (.5 + q.n3[f]), 1.2); q.segno(f, m * .8); q.H[f] -= m * 2.5
    def strada(q, P, larg, tipo='terra', c='#8b7a60', c2='#5f5240', passo=26, morb=1., dossi=True):     # P: punti; tipo terra, lastre o asfalto
        C = curva(P); f, d, s = q.lungo(C, larg * .95)
        if f is None: return
        w = larg / 2; e = np.abs(d) + (q.n2[f] - .5) * 16 * morb + (q.n3[f] - .5) * 9 * morb; m = liscio(4 + 7 * morb, -4 - 6 * morb, e - w)
        if tipo == 'terra':
            q.H[f] = q.H[f] * (1 - m * .8) + m * (q.n1[f] * 5 + 1); q.tinta(f, m * .8, hx(c) * (1 + (q.n2[f] - .5) * .3)[..., None]); q.ink[f] *= 1 - m * .9; so = q.rum(60, 3, .5, f=f)
            for k in (-.44, .44): r = np.exp(-((d + (so - .5) * 12 - k * w) / 5.) ** 2) * m * liscio(.2, .45, so); q.H[f] -= r * 3.6; q.tinta(f, r * .6, c2); t = np.exp(-((np.abs(d + (so - .5) * 12 - k * w) - 8) / 3.) ** 2) * m; q.H[f] += t * 1.6
            q.tinta(f, np.exp(-(d / (w * .24)) ** 2) * m * .3, hx(c) * 1.2)
        elif tipo == 'lastre':
            q.H[f] = q.H[f] * (1 - m) + m * 3; q.lastre(passo, 0, c, m=m, U=s / (passo * 1.45), V=d / passo + .5, f=f, var=.3, sterro=.2)
            b = np.exp(-((np.abs(d) - w - 5) / 4.5) ** 2) * liscio(.22, .36, q.n2[f]); k = tiri((s / 24).astype(F), np.zeros_like(s), q.seme2()); g = np.clip(1.6 - np.minimum(s % 24, 24 - s % 24), 0, 1); q.H[f] += b * (7 - g * 5); q.tinta(f, b * .85, hx(c) * (1.06 + .2 * (k - .5))[..., None]); q.segno(f, g * (b > .4) * .5)
        else:
            q.H[f] = q.H[f] * (1 - m) + m * 2; q.tinta(f, m * .9, hx(c) * (1 + (q.n2[f] - .5) * .24 + (q.n3[f] - .5) * .1)[..., None]); q.ink[f] *= 1 - m; t = ((s % 58) < 30) * cop(np.abs(d) - 2.6) * liscio(.36, .5, q.n2[f]); q.tinta(f, t * .7, c2)
            if dossi: b = np.exp(-((np.abs(d) - w - 4) / 4) ** 2) * liscio(.25, .4, q.n2[f]); q.H[f] += b * 6; q.tinta(f, b * .6, hx(c) * 1.35)
    def tubo(q, P, R, c, alt=8, giunti=78, morbido=True):
        C = curva(P, 7) if morbido else np.asarray(P, float); f, d, s = q.lungo(C, R * 1.6 + 3)
        if f is None: return
        d = np.abs(d); z = q.H[f]; cil = np.sqrt(np.clip(1 - (d / R) ** 2, 0, 1)); m = cop(d - R); base = float(np.median(z[d < R])) if (d < R).any() else 0; q.alza(f, m, base + alt + cil * R); ru = q.rum(46, 4, .6, f=f); q.tinta(f, m, hx(c) * (.9 + .24 * (ru - .5) * 2)[..., None]); q.tinta(f, m * liscio(.6, .8, ru) * .55, '#6b3f24'); q.ink[f] *= 1 - m; q.luc[f] = np.maximum(q.luc[f] * (1 - m), m * .35); q.segno(f, np.exp(-((d - R) / 1.2) ** 2) * .55)
        if giunti: g = np.abs((s % giunti) - giunti / 2) < 4; mg = cop(d - R * 1.3) * g; q.alza(f, mg, base + alt + np.sqrt(np.clip(1 - (d / R / 1.3) ** 2, 0, 1)) * R * 1.3); q.tinta(f, mg, hx(c) * .72); q.segno(f, (np.abs(np.abs((s % giunti) - giunti / 2) - 4) < .8) * (d < R * 1.3) * .6)
    def disco(q, x, y, R, alt, c, cono=0., cupola=0., m2=1.):
        f = q.fin(x, y, R + 3)
        if f is None: return None, None, None
        u, v = q.loc(f, x, y); d = np.hypot(u, v); m = cop(d - R) * m2; z = q.quota(x, y, max(4, R * .6)) + alt + (1 - np.clip(d / R, 0, 1)) * cono + np.sqrt(np.clip(1 - (d / R) ** 2, 0, 1)) * cupola; q.alza(f, m, z); q.tinta(f, m, c); q.ink[f] *= 1 - m; q.luc[f] *= 1 - m; q.emi[f] *= (1 - m)[..., None]; return f, d, np.arctan2(v, u)
    def blocco(q, x, y, w, l, a, alt, c, r=2., var=.12):            # un parallelepipedo: casse, basamenti, cabine
        f = q.fin(x, y, math.hypot(w, l) / 2 + 3)
        if f is None: return None, None, None
        u, v = q.loc(f, x, y, a); d = sd_rett(u, v, w / 2, l / 2, r); m = cop(d); q.alza(f, m, q.quota(x, y, min(w, l) * .4) + alt); q.tinta(f, m, hx(c) * (1 + (q.n3[f] - .5) * var * 2)[..., None]); q.ink[f] *= 1 - m; q.luc[f] *= 1 - m; q.emi[f] *= (1 - m)[..., None]; q.segno(f, np.exp(-(d / 1.1) ** 2) * .5); return f, u, v
    def cassa(q, x, y, L=17, a=None, c='#8a6c45'):
        a = q.r.uniform(0, PI) if a is None else a; f, u, v = q.blocco(x, y, L, L, a, L * .8, c, 1)
        if f is not None: m = np.maximum(np.abs(u), np.abs(v)) < L / 2 - 1; q.segno(f, ((np.abs(np.abs(u) - L * .32) < .8) | (np.abs(u - v) < 1.)) * m * .45)
    def barile(q, x, y, R=7, c='#7a4a2a'):
        f, d, _ = q.disco(x, y, R, 13, c)
        if f is not None: q.H[f] += (np.abs(d - R * .86) < 1) * 1.6; q.segno(f, (np.abs(d - R * .62) < .7) * .4 + (np.abs(d - R) < .8) * .5); q.luc[f] = np.maximum(q.luc[f], cop(d - R) * .3)
    def container(q, x, y, a, c, l=118, w=48, alt=30, storto=False):
        f, u, v = q.blocco(x, y, l, w, a, alt, c, 2)
        if f is None: return
        m = cop(sd_rett(u, v, l / 2 - 5, w / 2 - 3)); q.H[f] += np.abs(((u / 9) % 1) - .5) * 4.4 * m; q.C[f] *= (1 - m * (.16 * (np.abs(((u / 9) % 1) - .5) < .22)))[..., None]; q.segno(f, (np.abs(np.abs(u) - l / 2 + 5) < .9) * (np.abs(v) < w / 2) * .5); ru = q.rum(40, 4, .6, f=f); q.tinta(f, cop(sd_rett(u, v, l / 2, w / 2)) * liscio(.62, .8, ru) * .6, '#6d4329')
    def sacchi(q, P, file=2, c='#a08d69', L=17):
        C = curva(P, 4); pr = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]
        for k in range(file):
            for s in np.arange(k * L * .5, pr[-1], L * .96):
                i = min(len(C) - 2, int(np.searchsorted(pr, s))); a = math.atan2(*(C[i + 1] - C[i])[::-1]) + q.r.normal(0, .12); n = (-math.sin(a), math.cos(a)); o = (k - (file - 1) / 2) * 9; x, y = C[i][0] + n[0] * o, C[i][1] + n[1] * o; f = q.fin(x, y, L)
                if f is None: continue
                u, v = q.loc(f, x, y, a); d = np.maximum(np.abs(u) / (L * .52), 0) ** 3 + (np.abs(v) / 5.6) ** 2; m = np.clip((1 - d) * 3, 0, 1); z = q.quota(x, y, 3); q.H[f] = np.maximum(q.H[f], (z * .3 + 6 + 6 * np.sqrt(np.clip(1 - d, 0, 1))) * m + q.H[f] * (1 - m)); q.tinta(f, m, hx(c) * (.86 + .3 * q.r.random())); q.ink[f] *= 1 - m; q.segno(f, np.exp(-((d - 1) / .16) ** 2) * .5)
    def linea(q, P, c, larg=1, forza=1., chiusa=False):              # un tratto sottile: cavi, fili, graffi
        P = np.asarray(P, float) - [q.ox, q.oy]; x0, y0 = np.floor(P.min(0) - 4).astype(int); x1, y1 = np.ceil(P.max(0) + 4).astype(int); x0, y0, x1, y1 = max(0, x0), max(0, y0), min(q.w, x1), min(q.h, y1)
        if x1 - x0 < 2 or y1 - y0 < 2: return
        z = np.zeros((y1 - y0, x1 - x0), np.uint8); cv2.polylines(z, [((P - [x0, y0]) * 16).astype(np.int32)], chiusa, 255, larg, cv2.LINE_AA, 4); f = (slice(y0, y1), slice(x0, x1)); m = z / F(255) * forza
        if c is None: q.segno(f, m)
        else: q.tinta(f, m, c)
        return f, m
    def filo(q, P, R=8):                                            # filo spinato: paletti e spire
        C = curva(P, 5); pr = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]; t = np.linspace(0, pr[-1], int(pr[-1] / 1.6)); x, y = np.interp(t, pr, C[:, 0]), np.interp(t, pr, C[:, 1]); a = t / 13 * 2 * PI; n = np.gradient(np.stack([x, y], 1), axis=0); n /= np.hypot(*n.T)[:, None] + 1e-6; S = np.stack([x - n[:, 1] * np.sin(a) * R + n[:, 0] * np.cos(a) * R * .8, y + n[:, 0] * np.sin(a) * R + n[:, 1] * np.cos(a) * R * .8], 1); q.linea(S + [5, 6], None, 1, .42); q.linea(S, '#2b2724', 1, .85)
        for s in np.arange(6, pr[-1], 52): px, py = np.interp(s, pr, C[:, 0]), np.interp(s, pr, C[:, 1]); q.disco(px, py, 3.2, 26, '#5a4835')
    def trincea(q, P, larg=36, prof=20, c='#5a4a37', assi='#7b6548'):
        f, d, s = q.lungo(np.asarray(P, float), larg * 2.2)
        if f is None: return
        a = np.abs(d) + (q.n3[f] - .5) * 5; w = larg / 2; terr = np.exp(-((a - w - 13) / 9) ** 2); q.H[f] += terr * 9; q.tinta(f, terr * .55, hx(c) * 1.18); m = cop(a - w, 2.4); q.H[f] = q.H[f] * (1 - m) + m * -prof; q.tinta(f, m, hx(c) * .62); k = tiri((s / 9).astype(F), np.zeros_like(s), q.seme2()); g = np.abs((s / 9) % 1 - .5) < .38; b = cop(a - w * .56, 1.5) * g * (k > .1); q.H[f] += b * 4; q.tinta(f, b * .9, hx(assi) * (.7 + .4 * k)[..., None]); q.ink[f] *= 1 - m; q.segno(f, np.exp(-((a - w) / 1.5) ** 2) * .7)
    def carro(q, x, y, a, s=1., c='#5e5a4a', arso=True, lungo=1.):     # un cingolato generico, spesso bruciato
        if arso: q.bruciato(x, y, 78 * s, .75)
        l, w = 104 * s * lungo, 58 * s; f = q.fin(x, y, l)
        if f is None: return
        u, v = q.loc(f, x, y, a); z = q.quota(x, y, 10); ru = q.rum(30, 4, .6, f=f); sp = liscio(.35, .7, ru) * (.75 if arso else .25)
        def pez(d, h, col, inc=.55): m = cop(d); q.alza(f, m, z + h); q.tinta(f, m, col); q.ink[f] *= 1 - m; q.luc[f] *= 1 - m; q.segno(f, np.exp(-(d / 1.2) ** 2) * inc); return m
        for g in (-1, 1): e = sd_rett(u, v - g * (w / 2 - 6.5 * s), l / 2, 7 * s, 5 * s); m = pez(e, 10 * s, hx('#37332d')); q.H[f] += (np.abs((u / 6.4 / s) % 1 - .5) < .26) * 2.4 * m
        cc = hx(c) * (1 - sp)[..., None] + hx('#5b3a26') * sp[..., None]; m = pez(sd_rett(u + 2 * s, v, l / 2 - 5 * s, w / 2 - 14 * s, 3 * s), 17 * s - np.clip((u - l * .28) / (l * .2), 0, 1) * 9 * s, cc); q.segno(f, m * ((np.abs(v) < w * .2) & (np.abs(((u + l * .36) / 5.2 / s) % 1 - .5) < .17) & (u < -l * .26)) * .8)
        tx = -3 * s; pez(sd_rett(u - tx - 32 * s, v, 27 * s, 2.7 * s, 1.5), 27 * s, cc * .85); pez(sd_rett(u - tx - 58 * s, v, 5 * s, 4 * s, 1.5), 28 * s, cc * .7); pez(sd_rett(u - tx, v, 18 * s, 16.5 * s, 9 * s), 29 * s, cc * 1.08); d = np.hypot(u - tx + 5 * s, v + 6 * s); pez(d - 5.4 * s, 33 * s, cc * .9)
        if arso: h = np.hypot(u - tx - 6 * s, v - 5 * s) - 6 * s * (1 + (q.n3[f] - .5) * 1.4); m = cop(h); q.alza(f, m, z + 6); q.tinta(f, m, '#0f0c0a')
    def camion(q, x, y, a, s=1., c='#6b6650', arso=True):
        if arso: q.bruciato(x, y, 62 * s, .7)
        for px, pw, h, k in ((-14, 62, 20, 1.), (33, 24, 26, .92), (50, 10, 15, .8)): q.blocco(x + math.cos(a) * px * s, y + math.sin(a) * px * s, pw * s, 38 * s, a, h * s, hx(c) * k, 3)
        f = q.fin(x, y, 60 * s)
        if f is None: return
        u, v = q.loc(f, x, y, a); m = cop(sd_rett(u + 14 * s, v, 30 * s, 18 * s)); q.H[f] += m * (np.abs((u / 12 / s) % 1 - .5) < .14) * 3; q.C[f] *= (1 - m * .24 * (np.abs((u / 12 / s) % 1 - .5) < .2))[..., None]; g = cop(sd_rett(u - 41 * s, v, 2.6 * s, 14 * s)); q.tinta(f, g, '#1c1f20'); q.tinta(f, m * liscio(.5, .72, q.rum(34, 4, .6, f=f)) * .7, '#4d3222')
    def cisterna(q, x, y, R, c='#a2532a', alt=30):
        f, d, a = q.disco(x, y, R, alt, c, R * .16)
        if f is None: return
        m = cop(d - R); ra = np.abs(((a / (2 * PI) * 12) % 1) - .5) * d * 2 * PI / 12; q.segno(f, (np.abs(ra - d * PI / 12) < .9) * (d < R * .94) * .45 + (np.abs(d - R * .56) < .9) * .45); q.H[f] += (np.abs(d - R * .95) < 2.6) * 5; cola = q.rum(30, 4, .6, (1, 1), f=f); st = liscio(.5, .78, cola) * m; q.tinta(f, st * .55, '#5b2f1a'); q.C[f] *= (1 + (tiri((a / (2 * PI) * 12 + 40).astype(F), (d > R * .56).astype(F), q.seme2()) - .5) * .16 * m)[..., None]; q.luc[f] = np.maximum(q.luc[f], m * .3); b = q.r.uniform(0, 6); q.blocco(x + math.cos(b) * R * .28, y + math.sin(b) * R * .28, 17, 17, b, 5, hx(c) * .72); q.disco(x - math.cos(b) * R * .1, y - math.sin(b) * R * .3, 5, 6, hx(c) * .6)
        for k in range(3): t = b + .5 + k * .06; q.linea([(x + math.cos(t) * R * .92, y + math.sin(t) * R * .92), (x + math.cos(t) * R * 1.12, y + math.sin(t) * R * 1.12)], '#2c2622', 1)
    def colonna(q, x, y, R, alt=46, c='#b3a68c', base=True):
        if base: q.blocco(x, y, R * 2.9, R * 2.9, .0, 7, hx(c) * .86, 1)
        f, d, a = q.disco(x, y, R, alt, c)
        if f is not None: q.H[f] += (np.abs(d - R * .6) < 1.2) * 2 - (np.abs(np.sin(a * 6)) > .86) * (d > R * .8) * (d < R) * 4; q.segno(f, (np.abs(d - R * .6) < .8) * .4 + (np.abs(d - R) < 1) * .5)
    def colonna_caduta(q, x, y, a, L=120, R=10, c='#b3a68c'):
        t = -L / 2
        while t < L / 2: l = q.r.uniform(18, 34); m = t + l / 2; s = q.r.normal(0, 3); q.tubo([(x + math.cos(a) * t - math.sin(a) * s, y + math.sin(a) * t + math.cos(a) * s), (x + math.cos(a) * (t + l) - math.sin(a) * s, y + math.sin(a) * (t + l) + math.cos(a) * s)], R, c, 3, 0, False); t += l + q.r.uniform(2, 9)
    def statua(q, x, y, s=1., c='#a89c84', a=.6, alt=78):              # piedistallo e figura con il mantello, vista da sopra: la dice l'ombra
        q.blocco(x, y, 62 * s, 62 * s, a, 10, hx(c) * .82); q.blocco(x, y, 46 * s, 46 * s, a, 12, hx(c) * .95); f = q.fin(x, y, 40 * s)
        if f is None: return
        u, v = q.loc(f, x, y, a); z = q.quota(x, y, 5)
        ali = np.minimum(*(sd_rett((u - g * 25 * s) * math.cos(g * .42) + (v + 7 * s) * math.sin(g * .42), -(u - g * 25 * s) * math.sin(g * .42) + (v + 7 * s) * math.cos(g * .42), 21 * s, 6.5 * s, 5 * s) for g in (-1, 1)))
        for d, h, k in ((ali, alt * .78, 1.04), (np.hypot(u / 1.25, v) - 15 * s, alt * .45, .9), (np.hypot(u / 1.9, v + 2 * s) - 8 * s, alt * .72, 1.02), (np.hypot(u, v + 3 * s) - 6 * s, alt, 1.15)): m = cop(d); q.alza(f, m, z + h); q.tinta(f, m, hx(c) * k); q.ink[f] *= 1 - m; q.segno(f, np.exp(-(d / 1.2) ** 2) * .5)
        q.segno(f, cop(ali) * (np.abs((np.abs(u) / 5 / s) % 1 - .5) < .1) * (v > -7 * s) * .5)
    def antenna(q, x, y, s=1., alt=96, c='#4a4742', tiranti=3):
        q.blocco(x, y, 34 * s, 34 * s, .3, 8, '#8b8678'); f = q.fin(x, y, 13 * s)
        if f is None: return
        for k in range(tiranti): t = .5 + k * 2 * PI / tiranti; e = (x + math.cos(t) * 92 * s, y + math.sin(t) * 92 * s); q.linea([(x + 6, y + 8), (e[0] + 2, e[1] + 2)], None, 1, .3); q.linea([(x, y), e], '#26231f', 1, .9); q.blocco(*e, 9, 9, t, 6, '#7d776a')
        u, v = q.loc(f, x, y, .3); d = sd_rett(u, v, 8 * s, 8 * s); tr = np.minimum(np.abs(np.abs(u) - 7 * s), np.minimum(np.abs(np.abs(v) - 7 * s), np.minimum(np.abs(u - v), np.abs(u + v)))) - 1.; m = cop(np.maximum(d - 1, tr), 1); q.alza(f, m, q.quota(x, y, 4) + alt * .4); q.tinta(f, m, c); q.disco(x, y, 3.4 * s, alt, hx(c) * 1.4)
    def tenda(q, x, y, w, l, a, c, pieghe=5):                            # stoffa: teli, stendardi caduti
        f = q.fin(x, y, math.hypot(w, l) / 2 + 6)
        if f is None: return
        u, v = q.loc(f, x, y, a); o = np.sin(u / w * pieghe * 2 * PI + v * .05 + (q.n2[f] - .5) * 7); m = cop(sd_rett(u, v + o * 2, w / 2, l / 2, 2) + (q.n3[f] - .5) * 6 * (np.abs(v) > l * .4)); q.H[f] = q.H[f] * (1 - m) + m * (q.quota(x, y, 9) + 5 + o * 2.8); q.tinta(f, m * .95, hx(c) * (1 + o * .1 + (q.n3[f] - .5) * .2)[..., None]); q.ink[f] *= 1 - m
    def albero(q, x, y, R, c='#5d6237', morto=False):
        r = q.r
        if morto:
            for k in range(int(r.integers(5, 8))):
                a = k * 1.05 + r.normal(0, .3); P = [(x, y)]
                for _ in range(4): a += r.normal(0, .35); P.append((P[-1][0] + math.cos(a) * R * .3, P[-1][1] + math.sin(a) * R * .3))
                q.tubo(P, 1.7, '#5a4c3d', 10, 0)
            q.disco(x, y, R * .13, 22, '#6b5a47'); return
        for k in range(20): a = r.uniform(0, 2 * PI); d = R * .74 * (1 - k / 20) ** .5; q.chioma(x + math.cos(a) * d, y + math.sin(a) * d, R * r.uniform(.24, .4), hx(c) * r.uniform(.8, 1.22) * (.86 + .3 * k / 20), 14 + 26 * (1 - (d / R) ** 2))
    def chioma(q, x, y, R, c, alt):
        f = q.fin(x, y, R * 1.3)
        if f is None: return
        u, v = q.loc(f, x, y); fo = q.rum(max(7, R * .34), 2, .6, f=f); d = np.hypot(u, v) / R * (1 + (fo - .5) * .7); m = np.clip((1 - d) * 5, 0, 1); q.H[f] = np.maximum(q.H[f], (alt * np.sqrt(np.clip(1 - d * d, 0, 1)) + fo * 9 + 3) * m + q.H[f] * (1 - m)); q.tinta(f, m, c * (.74 + .55 * fo)[..., None]); q.ink[f] *= 1 - m
    def siepe(q, P, larg=22, c='#565c33'):
        C = curva(P, 5); pr = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]
        for s in np.arange(0, pr[-1], larg * .5):
            if q.r.random() < .93: q.chioma(np.interp(s, pr, C[:, 0]) + q.r.normal(0, 3), np.interp(s, pr, C[:, 1]) + q.r.normal(0, 3), larg * q.r.uniform(.5, .74), hx(c) * q.r.uniform(.8, 1.2), 13)
    def campo(q, x, y, w, l, a, c1, c2, passo=13, alt=3.5):             # solchi e filari
        f = q.fin(x, y, math.hypot(w, l) / 2 + 12)
        if f is None: return
        u, v = q.loc(f, x, y, a); m = liscio(6, -6, sd_rett(u, v, w / 2, l / 2, 10) + (q.n2[f] - .5) * 26); t = (v + (q.n2[f] - .5) * 9) / passo % 1; o = .5 + .5 * np.cos(t * 2 * PI); g = q.rum(10, 2, .6, f=f); q.H[f] = q.H[f] * (1 - m * .6) + m * (o * alt + g * 2); q.tinta(f, m * .86, hx(c1) * o[..., None] + hx(c2) * (1 - o)[..., None]); q.C[f] *= (1 + (g - .5) * .3 * m)[..., None]
    def rocce(q, x, y, R, c='#8d8168', alt=34, passo=None, schiacc=1., a=0.):   # uno sperone di roccia a scaglie
        f = q.fin(x, y, R * 1.45)
        if f is None: return
        u, v = q.loc(f, x, y, a); v = v * schiacc; p = passo or R * .34; A, B, k, ox, oy = _celle((u / p).astype(F), (v / p).astype(F), q.seme2(), .95); d = np.hypot(u, v) / R * (1 + (q.rum(R * .9, 3, f=f) - .5) * 1.1); m = np.clip((1 - d) * 9, 0, 1); g = (B - A) * p; z = alt * np.clip(1.2 - d, 0, 1) ** .6 * (.55 + .6 * k) + (ox * (k - .5) + oy * (tiri((k * 999).astype(F), (k * 77).astype(F), 5) - .5)) * p * 1.1; q.H[f] = np.maximum(q.H[f], (q.quota(x, y, 8) * .5 + z) * m + q.H[f] * (1 - m)); q.tinta(f, m * .92, hx(c) * (.82 + .36 * k + (q.n3[f] - .5) * .2)[..., None]); q.ink[f] *= 1 - m; q.segno(f, np.clip(1.4 - g, 0, 1) * m * .6)
    def altura(q, x, y, R, c, liv=3, alt=20, cima=None):                # una collina: gradoni di roccia, detriti ai piedi, la cima chiara
        f = q.fin(x, y, R * 1.55)
        if f is None: return
        u, v = q.loc(f, x, y); d = np.hypot(u, v) / R + (q.rum(R * .8, 4, f=f) - .5) * .5; fr = q.rum(26, 3, .6, (.5, 1.7), f=f); g = np.zeros_like(d); c = hx(c)
        for k in range(liv): e = 1. - k * .235 + (fr - .5) * .06; q2 = liscio(e + .018, e - .018, d); g += q2; s = np.exp(-((d - e - .02) / .032) ** 2); q.tinta(f, s * .8, c * .62); q.segno(f, np.exp(-((d - e) / .009) ** 2) * .65)
        q.H[f] += g * alt + (g > .5) * (q.rum(60, 4, f=f) * 6); t = np.clip(g / liv, 0, 1); q.tinta(f, (g > .4) * .8, c * (.86 + .3 * t + (q.n3[f] - .5) * .16 + (q.n2[f] - .5) * .2)[..., None]); cm = liscio(liv - 1.3, liv - .7, g); q.tinta(f, cm * .75, hx(cima) if cima is not None else c * 1.22); q.pietre(np.exp(-((d - 1.07) / .09) ** 2), int(R * .8), 3, 14, [c * .95, c * .8], f=f)
        for k in range(1, liv): q.pietre(np.exp(-((d - 1.05 + k * .235) / .04) ** 2), int(R * .22), 2, 7, c * .95, f=f)
    # ------------------------------------------------------------------ edifici
    def edificio(q, x, y, w, l, a=0., muro='#b3a48a', sp=15, alt=36, rovina=.4, pav='assi', cpav='#6f5a42', stanze=2, tetto=None, ctetto='#8b4a30', rtetto=.5, contraff=False, finestre=True, macerie=1.):
        f = q.fin(x, y, math.hypot(w, l) / 2 + 46)
        if f is None: return
        r = q.r; u, v = q.loc(f, x, y, a); nn = q.rum(105, 3, f=f) * .74 + q.rum(20, 2, f=f) * .26; nt = q.rum(120, 3, f=f); d = sd_rett(u, v, w / 2, l / 2); dentro = cop(d); z0 = 4.; q.H[f] = q.H[f] * (1 - dentro) + z0 * dentro; q.ink[f] *= 1 - dentro; q.luc[f] *= 1 - dentro; q.emi[f] *= (1 - dentro)[..., None]; cp = hx(cpav)
        if pav == 'assi': k = tiri((u / 74 + (np.floor(v / 9.5) % 3) * .37).astype(F), (v / 9.5).astype(F), q.seme2()); g = np.clip(1.3 - np.minimum(v % 9.5, 9.5 - v % 9.5), 0, 1); q.tinta(f, dentro, cp * (.8 + .42 * k)[..., None]); q.segno(f, g * dentro * .5); q.H[f] += k * 1.6 * dentro
        elif pav == 'piastrelle': i, j = np.floor(u / 17), np.floor(v / 17); k = tiri(i.astype(F), j.astype(F), q.seme2()); g = np.clip(1.2 - np.minimum(np.minimum(u % 17, 17 - u % 17), np.minimum(v % 17, 17 - v % 17)), 0, 1); q.tinta(f, dentro, cp * (.86 + .14 * ((i + j) % 2) * 1.6 + .2 * (k - .5))[..., None]); q.segno(f, g * dentro * .4); q.H[f] += (k > .9) * -2 * dentro
        else: q.tinta(f, dentro, cp * (.9 + .3 * (q.n2[f] - .5) + .16 * (q.n3[f] - .5))[..., None])
        q.C[f] *= (1 - dentro * .34 * liscio(.45, .7, q.n2[f]))[..., None]
        # muri: perimetro e stanze; dove il rumore e' basso sono crollati
        oriz = np.abs(np.abs(v) - l / 2) < np.abs(np.abs(u) - w / 2); s = np.where(oriz, u + w / 2, v + l / 2); L = np.where(oriz, w, l); m = cop(np.abs(d) - sp / 2); st = np.zeros_like(m)
        for k in range(stanze):
            if (k + (w > l)) % 2: p = r.uniform(-.22, .22) * w + (0 if stanze < 3 else (k - 1) * w * .24); st = np.maximum(st, cop(np.abs(u - p) - sp * .32) * dentro * ~(np.abs(v - r.uniform(-.3, .3) * l) < 13))
            else: p = r.uniform(-.22, .22) * l; st = np.maximum(st, cop(np.abs(v - p) - sp * .32) * dentro * ~(np.abs(u - r.uniform(-.3, .3) * w) < 13))
        lato = r.integers(0, 4); porta = (np.abs(s - L * .5) < 15) & (np.where(oriz, (v > 0) * 1, 2 + (u > 0)) == lato); vivo = liscio(rovina - .03, rovina + .03, nn) * ~porta; gr = 1 - np.floor(liscio(rovina + .2, rovina + .02, nn) * 5) / 5 * .62; mu = hx(muro); t = m * vivo; b = m * (1 - vivo); q.H[f] += b * 5 * q.n2[f]; q.tinta(f, b * .6, mu * .74)
        h = z0 + alt * gr; mat = tiri((s / 13 + (d > 0) * .5).astype(F), (d > 0).astype(F), q.seme2()); fin = finestre & (np.abs((s - L * .5 + 23) % 46 - 23) < 7) & (gr > .7) & (np.abs(s - L * .5) < L * .5 - 24); h = np.where(fin, z0 + alt * .42, h); q.alza(f, t, h + mat * 1.5); q.tinta(f, t, mu * (1.02 + .2 * (mat - .5) + .14 * (q.n3[f] - .5))[..., None] * np.where(fin, .62, 1)[..., None]); q.segno(f, t * ((np.abs(d) < .8) | (np.minimum((s + (d > 0) * 6.5) % 13, 13 - (s + (d > 0) * 6.5) % 13) < .7)) * .32); i = st * liscio(rovina, rovina + .06, nn); q.alza(f, i, z0 + alt * .82 * gr); q.tinta(f, i, mu * .95); q.segno(f, (np.abs(np.abs(d) - sp / 2) < 1.1) * vivo * .6)
        if contraff:
            for lx, ly, LL in ((0, -1, w), (0, 1, w), (-1, 0, l), (1, 0, l)):
                n = max(2, int(LL / 58))
                for k in range(n + 1):
                    p = (k / n - .5) * LL; px, py = (p, ly * l / 2) if lx == 0 else (lx * w / 2, p); px += lx * sp * .55; py += ly * sp * .55; e = sd_rett(u - px, v - py, sp * .62, sp * .62, 1); mb = cop(e) * (vivo > .5); q.alza(f, mb, z0 + alt * 1.12); q.tinta(f, mb, mu * 1.08); q.segno(f, np.exp(-(e / 1.1) ** 2) * (vivo > .5) * .5)
        if tetto == 'tegole':                        # due falde, tegole a file, travi scoperte nei buchi
            U, V, W2, L2 = (u, v, w / 2 + 8, l / 2 + 8) if w >= l else (v, u, l / 2 + 8, w / 2 + 8); av = np.abs(V); fila = np.floor(av / 9.5); iu = np.floor((U + (fila % 2) * 6.5) / 13); k = tiri(iu.astype(F), (fila * np.sign(V)).astype(F), q.seme2()); re = cop(sd_rett(U, V, W2, L2)); buco = nt + (k - .5) * .1 - .02 * (av > L2 - 12); su = re * (buco > rtetto); tr = re * (buco <= rtetto) * (buco > rtetto - .12) * (np.abs((U / 25) % 1 - .5) < .1); z = z0 + alt + 6 + (1 - av / L2) * L2 * .5
            q.alza(f, tr, z - 5); q.tinta(f, tr, '#4c3a2a'); q.ink[f] *= 1 - tr; q.alza(f, su, z + (1 - (av / 9.5) % 1) * -1.6 + k * .8); ct = hx(ctetto); q.tinta(f, su, ct * (.78 + .44 * k + (q.n2[f] - .5) * .36)[..., None]); q.ink[f] *= 1 - su; du = np.minimum((U + (fila % 2) * 6.5) % 13, 13 - (U + (fila % 2) * 6.5) % 13); q.segno(f, su * np.maximum((av % 9.5 < 1.1) * .5, (du < .6) * .26)); co = su * cop(av - 3.4); q.alza(f, co, z + 2.4); q.tinta(f, co, ct * 1.18)
            if r.random() < .7: c, s_ = math.cos(a), math.sin(a); p, o = r.uniform(-.3, .3) * w, r.uniform(-.2, .2) * l; q.blocco(x + p * c - o * s_, y + p * s_ + o * c, 21, 17, a, 24, mu * .8); q.blocco(x + p * c - o * s_, y + p * s_ + o * c, 10, 7, a, -6, '#14110f', 1)
        elif tetto == 'lamiera':
            U, V = (u, v) if w >= l else (v, u); W2, L2 = max(w, l) / 2 + 5, min(w, l) / 2 + 5; pn = np.floor(U / 44); k = tiri(pn.astype(F), (V > 0).astype(F), q.seme2()); re = cop(sd_rett(U, V, W2, L2)); su = re * (nt + (k - .5) * .16 > rtetto); on = np.abs((U / 7) % 1 - .5); q.alza(f, su, z0 + alt + 5 + on * 5 + (1 - np.abs(V) / L2) * L2 * .18 + k * 2); ct = hx(ctetto); q.tinta(f, su, ct * (.84 + .34 * k + on * .16)[..., None]); q.tinta(f, su * liscio(.52, .74, q.rum(52, 4, .6, f=f)) * .7, '#73452a'); q.ink[f] *= 1 - su; q.segno(f, su * (np.minimum(U % 44, 44 - U % 44) < .9) * .5); q.luc[f] = np.maximum(q.luc[f], su * .2)
        elif tetto == 'piano':                       # tetto calpestabile: parapetto, lastre, botole, camini
            k = tiri((u / 15).astype(F), (v / 15).astype(F), q.seme2()); re = cop(d + sp * .4); bu = nt + (k - .5) * .09; su = re * (bu > rtetto); ct = hx(ctetto); k2 = tiri((u / 62 + 50).astype(F), (v / 62 + 50).astype(F), q.seme2()); g = np.clip(1.6 - np.minimum(np.abs((u / 62 + .5) % 1 - .5), np.abs((v / 62 + .5) % 1 - .5)) * 62, 0, 1); q.alza(f, su, z0 + alt * .86 + k2 * 1.2 - g * 1.5); q.tinta(f, su, ct * (1 + (k2 - .5) * .13 + (q.n2[f] - .5) * .34 + (q.n3[f] - .5) * .1)[..., None]); q.ink[f] *= 1 - su; q.segno(f, su * g * .4); e = re * (np.abs(bu - rtetto) < .012); q.tinta(f, e * .5, ct * .6); pa = cop(np.abs(d + sp * .1) - sp * .5) * (vivo > .5); q.alza(f, pa, z0 + alt * 1.06 + mat * 1.5); q.tinta(f, pa, mu * (1.05 + .18 * (mat - .5))[..., None]); q.segno(f, (np.abs(np.abs(d + sp * .1) - sp * .5) < 1) * (vivo > .5) * .5); c, s_ = math.cos(a), math.sin(a)
            for _ in range(int(w * l / 26000) + 1):
                p, o = r.uniform(-.34, .34) * w, r.uniform(-.34, .34) * l; px, py = x + p * c - o * s_, y + p * s_ + o * c; ff = q.fin(px, py, 3)
                if ff is None or q.H[ff].mean() < z0 + alt * .7: continue
                j = r.random()
                if j < .4: g_, uu, vv = q.blocco(px, py, 30, 22, a, 9, mu * .7); g_ is not None and q.segno(g_, (sd_rett(uu, vv, 12, 8) < 0) * (np.abs((uu / 5) % 1 - .5) < .2) * .7)
                elif j < .7: q.disco(px, py, 10, 14, mu * .75); q.disco(px, py, 6.5, -5, '#1a1714')
                else: q.blocco(px, py, 26, 26, a, 5, mu * .62); q.blocco(px, py, 20, 20, a, 2, mu * .5)
        if macerie: vic = np.clip(cv2.GaussianBlur(m * (1 - vivo * .7), (0, 0), 13) * 3.1, 0, 1) * (.3 + q.n2[f]); q.pietre(vic, int(macerie * (w + l) * .42), 2, 9.5, [mu * .92, mu * .74, cp * .9], f=f)

    # ------------------------------------------------------------------ luce, pennello, inchiostro
    def luce(q, calda=(1.08, 1.0, .88), cielo=(.86, .95, 1.1), sole=.66, amb=.46, satura=.88):
        H = cv2.GaussianBlur(q.H, (0, 0), .75); gx, gy = cv2.Sobel(H, cv2.CV_32F, 1, 0, ksize=3) / 8, cv2.Sobel(H, cv2.CV_32F, 0, 1, ksize=3) / 8; lx, ly, lz = -.52, -.60, .61; n = 1 / np.sqrt(gx * gx + gy * gy + 1); dif = np.clip((-gx * lx - gy * ly + lz) * n, 0, None) / lz; dif = np.where(dif > 1, 1 + (dif - 1) * .72, dif); om = cv2.GaussianBlur(_ombra(H, .655, .756, .80, .10, 62), (0, 0), .9); ao = np.clip(_cavo(H), 0, 1); ao = .32 + .68 * ao; dir_ = sole * dif * (1 - om * .93)
        c = q.C * (amb * ao[..., None] * np.array(cielo, F) + dir_[..., None] * np.array(calda, F))
        hx_, hy_, hz_ = lx * .55, ly * .55, .83; sp = np.clip((-gx * hx_ - gy * hy_ + hz_) * n, 0, 1) ** 38 * q.luc * (1 - om * .9); c += (sp * .3)[..., None] * np.array([1., .97, .9], F)
        if q.emi.any(): al = sum(cv2.GaussianBlur(q.emi, (0, 0), s) * k for s, k in ((7, .5), (26, .42), (70, .3))); c = c * (1 + al * 2.2) + q.emi + al * .16
        g = c.mean(2, keepdims=True); return np.clip(g + (c - g) * satura, 0, 1.4).astype(F), H
    def dipinto(q, raggio=5, setole=.075, inchiostro=.8, curva_=(1.06, .92), **k):
        c, H = q.luce(**k); g = c.mean(2); gx, gy = cv2.Sobel(g, cv2.CV_32F, 1, 0, ksize=3), cv2.Sobel(g, cv2.CV_32F, 0, 1, ksize=3); E, G, K = (cv2.GaussianBlur(a, (0, 0), 3.2) for a in (gx * gx, gy * gy, gx * gy)); rad = np.sqrt((E - G) ** 2 + 4 * K * K); fi = .5 * np.arctan2(2 * K, E - G) + PI / 2; an = np.clip(rad / (E + G + 1e-6), 0, 1); peso = liscio(.2, .62, an) * liscio(3e-4, 4e-3, E + G); an = an * (.15 + .85 * peso)
        p = _pennello(c, fi.astype(F), an.astype(F), raggio) if raggio else c; p = p * .84 + c * .16
        # le setole: seguono la forma dove c'e', altrove un gesto largo
        lib = q.rum(380, 2) * 2 * PI; vx, vy = np.cos(2 * fi) * peso + np.cos(lib) * (1 - peso) * .6, np.sin(2 * fi) * peso + np.sin(lib) * (1 - peso) * .6; t = .5 * np.arctan2(cv2.GaussianBlur(vy.astype(F), (0, 0), 3), cv2.GaussianBlur(vx.astype(F), (0, 0), 3)); N = cv2.GaussianBlur(np.random.default_rng(q.seme + 5).random((q.h, q.w)).astype(F), (0, 0), .9); s = _scia(N, np.cos(t).astype(F), np.sin(t).astype(F), 11); s = np.clip((s - s.mean()) / (s.std() + 1e-6), -2.4, 2.4); p *= (1 + s * setole * .5)[..., None]
        e = np.hypot(cv2.Sobel(H, cv2.CV_32F, 1, 0, ksize=3), cv2.Sobel(H, cv2.CV_32F, 0, 1, ksize=3)); ink = np.clip(np.maximum(liscio(30, 96, e) * .62, cv2.GaussianBlur(q.ink, (0, 0), .55)), 0, 1) * inchiostro * (.42 + .8 * q.rum(30, 3)); ink = np.clip(ink, 0, .86)[..., None]; p = p * (1 - ink) + np.array([.105, .088, .078], F) * ink
        if q.velo.any(): a = np.clip(q.velo, 0, .8)[..., None]; p = p * (1 - a) + q.velo_c * a
        m = q.rum(520, 3); p *= (1 + (m - .5) * .2)[..., None]; gr = np.random.default_rng(q.seme + 9).random((q.h, q.w)).astype(F); p *= (1 + (cv2.GaussianBlur(gr, (0, 0), .7) - .5) * .11)[..., None]; return np.clip(np.clip(p * curva_[0], 0, 1) ** curva_[1], 0, 1)
