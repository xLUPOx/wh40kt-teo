#!/usr/bin/env python3
# Dipinge le tessere viste dall'alto, una per una: terreno dello scenario, tante rovine quanta Copertura, colline, voragini, luoghi speciali.
# Tutto nasce qui, da rumore e geometria: niente immagini prese da altre parti. Uso: python3 strumenti/dipingi.py [scenario ...] [--prova]
import sys, json, os, math, zlib
import numpy as np, cv2
from multiprocessing import Pool
QUI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); S = 640; FIN = 440
Y, X = np.mgrid[0:S, 0:S].astype(np.float32)
def h(c): c = c.lstrip('#'); return np.array([int(c[i:i+2], 16) for i in (0, 2, 4)], np.float32) / 255
def misto(a, b, t): return a + (b - a) * t[..., None] if a.ndim == 3 or np.ndim(t) == 2 else a + (b - a) * t
def liscio(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
class Pit:
    def __init__(s, seme): s.r = np.random.default_rng(seme)
    def rumore(s, scala, ott=4, allunga=(1, 1), giu=.5):
        o = np.zeros((S, S), np.float32); a, tot = 1., 0.
        for k in range(ott):
            n = (max(2, int(S / scala[0] / allunga[0] * 2 ** k)) + 3, max(2, int(S / scala[0] / allunga[1] * 2 ** k)) + 3) if isinstance(scala, tuple) else (max(2, int(S / scala / allunga[0] * 2 ** k)) + 3, max(2, int(S / scala / allunga[1] * 2 ** k)) + 3)
            g = s.r.random(n).astype(np.float32); o += a * cv2.resize(g, (S, S), interpolation=cv2.INTER_CUBIC); tot += a; a *= giu
        o /= tot; m, d = o.mean(), o.std() + 1e-6; return np.clip(.5 + (o - m) / d * .2, 0, 1)
TEMI = {  # terra scura, media, chiara; muro, pavimento interno, lastra, dettaglio, acqua
 'fogne': ('#3a3f38', '#565c50', '#757a69', '#8a8675', '#4d5148', '#646a5d', '#7d5a3a', '#2c4a43'),
 'via': ('#5b4c3a', '#7f6d55', '#a08d70', '#b3a283', '#6f5f4b', '#93816a', '#8a5a3a', '#3f5a5c'),
 'trincee': ('#443726', '#665338', '#85704e', '#8f8064', '#544632', '#75664b', '#70492c', '#3d4a3a'),
 'stazione': ('#41444a', '#5d6167', '#7d8187', '#8f9298', '#50535a', '#6d7178', '#8a6a3a', '#35505c'),
 'relitto': ('#574536', '#7a6450', '#9b846a', '#7f8488', '#5a5148', '#857562', '#8c4f2c', '#3c4c50'),
 'deposito': ('#45403a', '#635c53', '#847b6f', '#938a7b', '#544d45', '#746c61', '#9a5a2a', '#34474a'),
 'scudi': ('#3c4648', '#586567', '#788789', '#8b9899', '#4c5759', '#6a787a', '#8b7a3a', '#2f5a60'),
 'pista': ('#4b4a45', '#6a6962', '#8c8a80', '#98958a', '#59574f', '#7b7970', '#a07a34', '#3b5054'),
 'faglia': ('#3a2f2a', '#594943', '#776660', '#85756d', '#4a3e39', '#695a53', '#a0502a', '#5a2a1c'),
 'scafo': ('#33393f', '#4a525a', '#667079', '#7f8890', '#3e464d', '#5a646d', '#96602c', '#2a4652'),
 'guglie': ('#453f45', '#645c62', '#857b80', '#968b8c', '#544c52', '#756b70', '#7c4a3a', '#39464f'),
 'alture': ('#4a4530', '#6b6446', '#8d855f', '#9c9071', '#5a5239', '#7c7353', '#80552f', '#3f5148'),
}
TEMA = {1: 'fogne', 2: 'via', 3: 'trincee', 4: 'stazione', 5: 'relitto', 6: 'trincee', 7: 'deposito', 8: 'scudi', 9: 'pista', 10: 'faglia', 11: 'scafo', 12: 'guglie', 13: 'alture', 14: 'alture', 15: 'alture'}

class Tela:
    def __init__(s, p, tema):
        s.p, s.t, s.nome = p, [h(c) for c in TEMI[tema]], tema; r = p.r
        n1, n2, n3 = p.rumore(190, 5), p.rumore(70, 4), p.rumore(16, 3); s.n1, s.n2, s.n3 = n1, n2, n3
        t = np.clip(n1 * .65 + n2 * .35, 0, 1); col = np.where(t[..., None] < .5, misto(s.t[0], s.t[1], np.clip(t * 2, 0, 1)), misto(s.t[1], s.t[2], np.clip(t * 2 - 1, 0, 1)))
        s.col = col * (1 + (n3 - .5)[..., None] * .22); s.H = (n1 * 7 + n2 * 4 + n3 * 1.3).astype(np.float32); s.ink = np.zeros((S, S), np.float32); s.muro = np.zeros((S, S), np.float32)
    def masc(s, fn): m = np.zeros((S, S), np.uint8); fn(m); return (m / 255.).astype(np.float32)
    def tinge(s, m, c, f=1.): s.col = s.col * (1 - (m * f)[..., None]) + c * (m * f)[..., None]
    # lastre di pietra o cemento, con fughe, alcune rotte
    def lastre(s, passo, ang, forza=.8, chiaro=None):
        r = s.p.r; c, q = math.cos(ang), math.sin(ang); u = (X * c + Y * q) + (s.n2 - .5) * 10; v = (-X * q + Y * c) + (s.n1 - .5) * 10; iv = np.floor(v / passo); u = u + (iv % 2) * passo * .5; iu = np.floor(u / passo); fu, fv = u / passo - iu, v / passo - iv
        d = np.minimum(np.minimum(fu, 1 - fu), np.minimum(fv, 1 - fv)) * passo; tab = r.random((97, 89)).astype(np.float32); k = tab[(iu.astype(int) * 7 + 31) % 97, (iv.astype(int) * 5 + 17) % 89]
        c_ = s.t[5] if chiaro is None else chiaro; vivo = liscio(.18, .5, s.n1 * .6 + k * .55) * forza; s.tinge(vivo * .75, c_ * (.82 + .36 * k)[..., None] if False else c_, 1); s.col *= (1 + (k - .5) * .26 * vivo)[..., None]; f = 1 - liscio(1.2, 3.4, d); s.H += vivo * (2.2 + k * 2.2) - f * 2.6 * vivo; s.ink = np.maximum(s.ink, f * .55 * vivo)
    def strada(s, a, b, larg, col=None, marciapiede=True):
        r = s.p.r; m = np.zeros((S, S), np.uint8); mid = ((a[0] + b[0]) / 2 + r.normal(0, 34), (a[1] + b[1]) / 2 + r.normal(0, 34)); pts = [((1 - t) ** 2 * a[0] + 2 * t * (1 - t) * mid[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * mid[1] + t * t * b[1]) for t in np.linspace(0, 1, 40)]
        cv2.polylines(m, [np.array(pts, np.int32)], False, 255, int(larg), cv2.LINE_AA); d = cv2.distanceTransform((m < 128).astype(np.uint8), cv2.DIST_L2, 5); f = liscio(5, -1, d + (s.n2 - .5) * 14); c = s.t[0] * 1.02 if col is None else col; s.tinge(f * .82, c); s.col *= (1 + (s.p.rumore(9, 2) - .5) * .16 * f)[..., None]; s.H = s.H * (1 - f * .75) + f * 1.5
        if marciapiede: e = np.exp(-((d - 7) / 3.2) ** 2) * liscio(.3, .5, s.n2); s.H += e * 4; s.tinge(e * .5, s.t[2])
        dash = np.zeros((S, S), np.uint8)
        for i in range(0, 38, 6): cv2.line(dash, tuple(int(v) for v in pts[i]), tuple(int(v) for v in pts[i + 2]), 255, 4, cv2.LINE_AA)
        s.tinge(dash / 255. * liscio(.42, .6, s.n2) * .5, s.t[2] * 1.15)
    def cratere(s, x, y, R):
        d = np.hypot(X - x, Y - y) + (s.n2 - .5) * R * .7; t = d / R; s.H += np.where(t < 1, -(1 - t * t) * R * .2, 0) + np.exp(-((t - 1.08) / .2) ** 2) * R * .12; b = np.exp(-(np.maximum(t, 0) / 1.35) ** 2.4); raggi = .5 + .5 * np.sin(np.arctan2(Y - y, X - x) * 11 + s.n1 * 9); s.tinge(np.clip(b * (.62 + .25 * raggi), 0, 1) * .8, s.t[0] * .52)
    def pietre(s, m, n, lo, hi, col=None, alte=1.):      # macerie: pietre poligonali, piu' fitte dove m e' alto
        r = s.p.r; pr = np.clip(m, 0, 1).ravel(); tot = pr.sum()
        if tot < 5: return
        idx = r.choice(S * S, n, p=pr / tot); strato = np.zeros((S, S), np.float32); tono = np.zeros((S, S), np.float32); dim = lo + (hi - lo) * r.random(n) ** 2.6
        for k in np.argsort(-dim):
            y, x = divmod(int(idx[k]), S); q = r.integers(4, 7); a = np.sort(r.random(q)) * 2 * math.pi; R = dim[k] * (.7 + .5 * r.random(q)); P = np.stack([x + np.cos(a) * R, y + np.sin(a) * R], 1); z = np.zeros((S, S), np.uint8) if False else None
            x0, y0, x1, y1 = [int(v) for v in (max(0, P[:, 0].min() - 2), max(0, P[:, 1].min() - 2), min(S, P[:, 0].max() + 3), min(S, P[:, 1].max() + 3))]
            if x1 - x0 < 2 or y1 - y0 < 2: continue
            z = np.zeros((y1 - y0, x1 - x0), np.uint8); cv2.fillPoly(z, [((P - [x0, y0]) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); zf = z / 255.; hh = dim[k] * (.45 + .5 * r.random()) * alte; pend = 1 + ((X[y0:y1, x0:x1] - x) * r.normal(0, .5) + (Y[y0:y1, x0:x1] - y) * r.normal(0, .5)) / (dim[k] * 3); strato[y0:y1, x0:x1] = np.maximum(strato[y0:y1, x0:x1], zf * hh * pend); tono[y0:y1, x0:x1] = np.where(zf > .4, .74 + .5 * r.random(), tono[y0:y1, x0:x1])
        c = s.t[3] if col is None else col; g = (tono > 0).astype(np.float32); s.col = np.where(g[..., None] > 0, c * tono[..., None] * (1 + (s.n3 - .5)[..., None] * .2), s.col); s.H += strato
    # un edificio in rovina: perimetro, stanze, contrafforti; il rumore ne fa crollare dei pezzi
    def edificio(s, cx, cy, w, l, ang, alt=30, spess=15, stanze=2, crollo=.4, contraff=True, tetto=False):
        r = s.p.r; c, q = math.cos(ang), math.sin(ang); R = lambda x, y: (cx + x * c - y * q, cy + x * q + y * c); poly = np.array([R(-w / 2, -l / 2), R(w / 2, -l / 2), R(w / 2, l / 2), R(-w / 2, l / 2)]); I = lambda P: (np.array(P) * 16).astype(np.int32)
        dentro = s.masc(lambda m: cv2.fillPoly(m, [I(poly)], 255, cv2.LINE_AA, 4)); s.tinge(dentro * .85, s.t[4] * (.95 + .1 * r.random())); s.H = s.H * (1 - dentro * .7) + dentro * 3; s.col *= (1 + (s.p.rumore(26, 3) - .5) * .34 * dentro)[..., None]
        pav = np.floor(((X - cx) * c + (Y - cy) * q) / 21) + np.floor((-(X - cx) * q + (Y - cy) * c) / 21); fuga = liscio(.86, 1, np.maximum(np.abs(((X - cx) * c + (Y - cy) * q) / 21 % 1 - .5), np.abs((-(X - cx) * q + (Y - cy) * c) / 21 % 1 - .5)) * 2); s.col *= (1 - .16 * fuga * dentro)[..., None]; s.col *= (1 + .07 * ((pav % 2) - .5) * dentro)[..., None]
        muri = np.zeros((S, S), np.uint8); cv2.polylines(muri, [I(poly)], True, 255, spess, cv2.LINE_AA, 4)
        for k in range(stanze):
            if r.random() < .5: x = r.uniform(-.25, .25) * w; a, b = R(x, -l / 2), R(x, l / 2)
            else: y = r.uniform(-.25, .25) * l; a, b = R(-w / 2, y), R(w / 2, y)
            cv2.line(muri, tuple(I([a])[0]), tuple(I([b])[0]), 255, max(6, spess - 4), cv2.LINE_AA, 4)
        if contraff:
            for lato, L in (((0, -1), w), ((0, 1), w), ((-1, 0), l), ((1, 0), l)):
                n = max(2, int(L / 46))
                for i in range(n + 1):
                    t = (i / n - .5) * L; x, y = (t, lato[1] * l / 2) if lato[0] == 0 else (lato[0] * w / 2, t); P = R(x + lato[0] * spess * .5, y + lato[1] * spess * .5); d = spess * .62; Q = [(P[0] + dx * c - dy * q, P[1] + dx * q + dy * c) for dx, dy in ((-d, -d), (d, -d), (d, d), (-d, d))]; cv2.fillPoly(muri, [I(Q)], 255, cv2.LINE_AA, 4)
        m = muri / 255.; nn = s.p.rumore(95, 3) * .75 + s.p.rumore(22, 2) * .25; vivo = liscio(crollo - .035, crollo + .035, nn); basso = m * (1 - vivo); m2 = m * vivo; scal = 1 - .55 * liscio(crollo + .28, crollo + .04, nn); grad = np.floor(scal * 6) / 6
        s.H = np.where(m2 > .5, 3 + alt * grad, s.H); tono = 1 + (s.p.rumore(12, 2) - .5) * .36; s.col = np.where(m2[..., None] > .5, s.t[3] * 1.12 * tono[..., None], s.col); s.tinge(basso * .6, s.t[3] * .8); s.H += basso * 5 * s.n2; s.muro = np.maximum(s.muro, m2); vicino = np.clip(cv2.GaussianBlur(m * (1 - vivo * .55), (0, 0), 15) * 3.4, 0, 1); s.pietre(vicino * (.35 + s.n2), int(150 + w * l / 260), 2, 9)
        if tetto: t = dentro * liscio(.5, .56, s.p.rumore(120, 3)) * (1 - m); righe = .5 + .5 * np.sin(((X - cx) * c + (Y - cy) * q) * .5); s.H = np.where(t > .5, alt * .82 + righe * 2 + np.abs(-(X - cx) * q + (Y - cy) * c) * -.05, s.H); s.col = np.where((t > .5)[..., None], s.t[6] * (.62 + .22 * righe)[..., None] * (1 + (s.n2 - .5)[..., None] * .5), s.col)
        return m2
    def tubo(s, a, b, R, col=None, giunti=True):
        ax, ay = a; bx, by = b; L = math.hypot(bx - ax, by - ay) + 1e-6; t = np.clip(((X - ax) * (bx - ax) + (Y - ay) * (by - ay)) / L / L, 0, 1); d = np.hypot(X - ax - t * (bx - ax), Y - ay - t * (by - ay)); m = d < R; cil = np.sqrt(np.clip(1 - (d / R) ** 2, 0, 1)) * R; s.H = np.where(m, np.maximum(s.H, 4 + cil * 1.1), s.H); c = s.t[6] if col is None else col; s.col = np.where(m[..., None], c * (.72 + .42 * s.n2)[..., None], s.col); s.muro = np.maximum(s.muro, m * .8)
        if giunti: g = (np.abs(((t * L) % 74) - 37) < 4) & (d < R * 1.22); s.H = np.where(g, np.maximum(s.H, 6 + R * 1.05), s.H); s.col = np.where(g[..., None], s.t[3] * .8, s.col)
    def cisterna(s, x, y, R, alt=26):
        d = np.hypot(X - x, Y - y); m = d < R; s.H = np.where(m, alt + np.sqrt(np.clip(1 - (d / R) ** 2, 0, 1)) * R * .25 + (np.abs(d - R * .93) < 3.5) * 4, s.H); a = np.arctan2(Y - y, X - x); pan = np.abs(((a / (2 * math.pi) * 10) % 1) - .5) > .47; an = np.abs(d - R * .55) < 1.8; s.col = np.where(m[..., None], (s.t[6] * .62 + s.t[3] * .32) * (.8 + .4 * s.n2)[..., None], s.col); s.ink = np.maximum(s.ink, ((pan | an) & m) * .5); s.muro = np.maximum(s.muro, m * .9)
    def colonna(s, x, y, R, alt=34): d = np.hypot(X - x, Y - y); m = d < R; s.H = np.where(m, alt, s.H); s.col = np.where(m[..., None], s.t[3] * 1.15, s.col); b = (np.maximum(np.abs(X - x), np.abs(Y - y)) < R * 1.32) & ~m; s.H = np.where(b, np.maximum(s.H, 9), s.H); s.col = np.where(b[..., None], s.t[3] * .9, s.col); s.muro = np.maximum(s.muro, m * 1.)
    def piastre(s, passo, ang=0., forza=1.):      # ponti di metallo: pannelli, rivetti, passerelle grigliate
        r = s.p.r; c, q = math.cos(ang), math.sin(ang); u, v = (X * c + Y * q), (-X * q + Y * c); iu, iv = np.floor(u / passo), np.floor(v / (passo * .75)); fu, fv = (u / passo - iu) * passo, (v / (passo * .75) - iv) * passo * .75; d = np.minimum(np.minimum(fu, passo - fu), np.minimum(fv, passo * .75 - fv)); tab = r.random((97, 89)).astype(np.float32); k = tab[(iu.astype(int) * 7 + 31) % 97, (iv.astype(int) * 5 + 17) % 89]; s.tinge(np.full((S, S), .8 * forza, np.float32), s.t[1]); s.col *= (1 + (k - .5) * .34 * forza)[..., None]; f = 1 - liscio(1.2, 3, d); s.H = s.H * .35 + k * 3 - f * 3; s.ink = np.maximum(s.ink, f * .6); riv = (np.hypot((fu % 26) - 13, 0) < 2.2) & (np.abs(d - 7) < 2.2); s.H += riv * 2.5; g = k > .86; s.col = np.where((g & ((np.floor(u / 5) + np.floor(v / 5)) % 2 == 0))[..., None], s.t[0] * .55, s.col)
    def acqua(s, m, prof=6): s.H = s.H * (1 - m) + m * (-prof + s.p.rumore(26, 2) * .8); on = .5 + .5 * np.sin((X * .8 + Y * 1.5 + s.n1 * 90) * .11); s.tinge(m * .94, s.t[7]); s.col *= (1 + (on - .5) * .2 * m)[..., None]; s.tinge(m * liscio(.86, .98, on * .6 + s.n2 * .5) * .4, s.t[2]); b = np.clip(cv2.GaussianBlur(m, (0, 0), 6) * (1 - m) * 2, 0, 1); s.tinge(b * .55, s.t[0] * .6)
    # collina: gradoni di roccia, la cima piu' chiara
    def collina(s, x, y, R, liv=3, alt=17):
        d = np.hypot((X - x) * s.p.r.uniform(.92, 1.08), Y - y) / R + (s.p.rumore(150, 4) - .5) * .72; g = np.zeros((S, S), np.float32)
        for k in range(liv): q = liscio(1.02 - k * .27, .985 - k * .27, d); g += q; e = np.exp(-((d - (1.0 - k * .27)) / .035) ** 2); s.tinge(e * .55, s.t[0] * .75); s.ink = np.maximum(s.ink, np.exp(-((d - (1.01 - k * .27)) / .012) ** 2) * .5)
        s.H += g * alt + (g > .5) * s.p.rumore(34, 3) * 6; s.tinge(np.clip(g / liv, 0, 1) * .55, s.t[2] * 1.12); fr = s.p.rumore(24, 3, (3, 1)); s.ink = np.maximum(s.ink, liscio(.72, .8, fr) * np.clip(g, 0, 1) * .3); s.pietre(np.clip(np.exp(-((d - 1.06) / .1) ** 2), 0, 1), 150, 3, 12, s.t[2] * .95)
    def voragine(s, scafo=False):
        a = s.p.r.uniform(-.4, .4) + math.pi / 4 * s.p.r.choice([-1, 1]); u = ((X - S / 2) * math.cos(a) + (Y - S / 2) * math.sin(a)); v = (-(X - S / 2) * math.sin(a) + (Y - S / 2) * math.cos(a)); larg = 175 + (s.p.rumore(150, 4) - .5) * 210 + (s.p.rumore(38, 3) - .5) * 60; d = np.abs(v + np.sin(u / 120) * 26) - larg * np.clip(1.25 - np.abs(u) / S * .7, .35, 1.2); m = liscio(4, -4, d)
        for k, f in enumerate((.95, .7, .42)): q = liscio(4, -4, d + 24 + k * 30 + (s.n2 - .5) * 34); s.tinge(q, s.t[0] * f * .62); s.H = np.where(q > .5, -26 - k * 34 + s.n2 * 9, s.H)
        s.tinge(liscio(-88, -140, d) * .97, np.array([.018, .016, .022], np.float32)); s.H = np.where((m > .5) & (d > -24), -9 + s.n2 * 6, s.H); s.ink = np.maximum(s.ink, np.exp(-(d / 3.2) ** 2) * .9)
        if scafo: st = (s.p.r.random((S // 2, S // 2)) > .9975).astype(np.float32); st = cv2.GaussianBlur(cv2.resize(st, (S, S)), (0, 0), 1.1) * 3; s.stelle = st * liscio(-100, -150, d); s.pietre(np.exp(-((d - 6) / 12) ** 2), 160, 3, 13, s.t[3] * .9)
        else: lava = liscio(.6, .72, s.p.rumore(60, 4)) * liscio(-112, -160, d); s.brace = lava; s.pietre(np.exp(-((d - 10) / 14) ** 2), 130, 3, 11, s.t[2] * .8)
    def finito(s):
        p = s.p; H = cv2.GaussianBlur(s.H.astype(np.float32), (0, 0), .9); gx, gy = cv2.Sobel(H, cv2.CV_32F, 1, 0, ksize=3) / 8, cv2.Sobel(H, cv2.CV_32F, 0, 1, ksize=3) / 8; n = 1 / np.sqrt(gx * gx * 1.2 + gy * gy * 1.2 + 1); lx, ly, lz = -.55, -.62, .56; dif = np.clip((-gx * lx * 1.1 - gy * ly * 1.1 + lz) * n, 0, 1.6) / lz
        om = np.full((S, S), -1e9, np.float32); px, py = .664, .748
        for k in range(1, 46): M = np.float32([[1, 0, px * k * 1.35], [0, 1, py * k * 1.35]]); om = np.maximum(om, cv2.warpAffine(H, M, (S, S), borderMode=cv2.BORDER_REPLICATE) - k * 1.35 * .82)
        ombra = cv2.GaussianBlur(np.clip((om - H) / 5, 0, 1), (0, 0), 1.6); ao = np.clip((cv2.GaussianBlur(H, (0, 0), 13) - H) / 26, 0, .5)
        c = s.col * (.36 + .64 * np.clip(dif, .15, 1.45))[..., None]; fredda = np.array([.55, .57, .68], np.float32); c = c * (1 - ombra[..., None] * (1 - fredda * .86)); c *= (1 - ao * .85)[..., None]; c = np.clip(c, 0, 1)
        if hasattr(s, 'brace'): c = c * (1 - s.brace[..., None] * .9) + np.array([.86, .34, .1], np.float32) * s.brace[..., None] * (.55 + .5 * s.n3)[..., None]
        if hasattr(s, 'stelle'): c = np.clip(c + s.stelle[..., None] * .8, 0, 1)
        # pennello: Kuwahara (la media del quadrante piu' uniforme), poi le pennellate
        def kuwa(c, R):
            g = c.mean(2); k = 2 * R + 1; mi = cv2.blur(g, (R + 1, R + 1)); q = cv2.blur(g * g, (R + 1, R + 1)) - mi * mi; cm = cv2.blur(c, (R + 1, R + 1)); best = None; o = R // 2 + 1
            for dx, dy in ((-o, -o), (o, -o), (-o, o), (o, o)): M = np.float32([[1, 0, dx], [0, 1, dy]]); v = cv2.warpAffine(q, M, (S, S), borderMode=cv2.BORDER_REFLECT); w = cv2.warpAffine(cm, M, (S, S), borderMode=cv2.BORDER_REFLECT); best, out = (v, w) if best is None else (np.minimum(best, v), np.where((v < best)[..., None], w, out))
            return out
        d = kuwa(kuwa(c.astype(np.float32), 6), 4); c = d * .78 + c * .22
        pen = (p.rumore(30, 3, (.35, 3.2)) + p.rumore(30, 3, (3.2, .35))) * .5; c *= (1 + (pen - .5) * .3)[..., None]
        # inchiostro sui bordi dei volumi
        e = np.hypot(cv2.Sobel(H, cv2.CV_32F, 1, 0, ksize=3), cv2.Sobel(H, cv2.CV_32F, 0, 1, ksize=3)); ink = liscio(26, 74, e) * (.5 + .7 * p.rumore(18, 2)); ink = np.maximum(cv2.GaussianBlur(ink, (0, 0), .8), cv2.GaussianBlur(s.ink, (0, 0), .7) * .8); c = c * (1 - np.clip(ink, 0, .82)[..., None]) + np.array([.11, .095, .085], np.float32) * np.clip(ink, 0, .82)[..., None]
        mac = p.rumore(230, 3); c *= (1 + (mac - .5) * .34)[..., None]; g = c.mean(2, keepdims=True); c = g + (c - g) * .94; bd = np.minimum(np.minimum(X, S - X), np.minimum(Y, S - Y)); c *= (.62 + .38 * liscio(0, 46, bd + (s.n2 - .5) * 16))[..., None]; c *= (.55 + .45 * liscio(0, 5, bd))[..., None]
        c = np.clip(c * 1.24, 0, 1) ** .88; return cv2.resize(np.clip(c, 0, 1), (FIN, FIN), interpolation=cv2.INTER_AREA)

def tessera(sc, t):
    seme = zlib.crc32(f"{sc}-{t['nome']}-v4".encode()); p = Pit(seme); r = p.r; tema = TEMA[sc]; T = Tela(p, tema); cop = t.get('cop') or 0; cl = t['classi']; C = S / 2; metallo = tema in ('scafo', 'scudi', 'fogne'); ang = r.choice([0, math.pi / 2]) + r.normal(0, .06) + (r.choice([0, .78]) if r.random() < .22 else 0)
    if 'x' in cl: (T.piastre(96) if tema == 'scafo' else T.lastre(70, .3, .4)); T.voragine(tema == 'scafo'); return T.finito()
    if tema == 'scafo': T.piastre(r.choice([92, 118]), 0 if r.random() < .8 else math.pi / 2)
    elif tema in ('scudi', 'fogne', 'pista', 'deposito', 'stazione'): T.lastre(r.choice([84, 106, 128]), ang * .5, .95)
    elif tema in ('via', 'guglie'): T.lastre(r.choice([46, 58, 72]), ang, .9)
    else: T.lastre(60, ang, .28)
    speciale = {a['aria'] for a in t['altri']}; ob = bool(t['ob']); collina = 'c3' in cl and sc in (12, 13, 14, 15)
    if tema == 'fogne' and r.random() < .75 and cop < 3: y0 = r.uniform(.25, .75) * S; oriz = r.random() < .5; q = Y if oriz else X; T.acqua(liscio(3, -3, np.abs(q - y0 + (T.n1 - .5) * 30) - r.uniform(38, 66)))
    if tema in ('trincee', 'relitto', 'alture', 'faglia') and r.random() < .3 and not collina: T.acqua(liscio(.03, -.03, np.hypot(X - r.uniform(100, 540), Y - r.uniform(100, 540)) / r.uniform(260, 420) + (p.rumore(120, 4) - .5) * 1.1 - .12) * .9, 3)
    if collina: T.collina(C + r.normal(0, 18), C - 14 + r.normal(0, 14), 262, 3); [T.colonna(C + math.cos(a) * 92, C - 14 + math.sin(a) * 80, 11, T.H[int(C), int(C)] + 14) for a in np.linspace(.4, 5.4, 5)] if sc == 12 else None
    else:
        if tema not in ('scafo', 'fogne') and r.random() < (.75 if cop < 2 else .4): l = r.integers(0, 4); a, b = [((-20, r.uniform(120, 520)), (S + 20, r.uniform(120, 520))), ((r.uniform(120, 520), -20), (r.uniform(120, 520), S + 20)), ((-20, r.uniform(80, 300)), (r.uniform(120, 520), S + 20)), ((r.uniform(120, 520), -20), (S + 20, r.uniform(300, 560)))][l]; T.strada(a, b, r.uniform(66, 104))
        for _ in range(int(r.integers(1, 4)) if cop == 0 else int(r.integers(0, 3))): T.cratere(r.uniform(60, 580), r.uniform(60, 580), r.uniform(26, 62) if cop else r.uniform(30, 84))
        if speciale & {'beacon', 'generator'}:
            d = np.hypot(X - C, Y - C + 30); [T.tubo((C, C - 30), (C + math.cos(a) * 420, C - 30 + math.sin(a) * 420), 9) for a in (r.uniform(0, 1.5) + np.array([0, 2.1, 4.2]))]; m = liscio(2, -2, d - 128); T.H = np.where(m > .5, 9, T.H); T.tinge(m * .9, T.t[5]); [T.__setattr__('ink', np.maximum(T.ink, (np.abs(d - q) < 2) * .7)) for q in (128, 104, 58)]; T.cisterna(C, C - 30, 54, 30); [T.colonna(C + math.cos(a) * 104, C - 30 + math.sin(a) * 104, 10, 24) for a in np.linspace(0, 2 * math.pi, 7)[:6]]
        elif sc == 9 and t['nome'] == 'C2': d = np.hypot(X - C, Y - C); m = liscio(2, -2, d - 252); T.H = T.H * (1 - m) + 10 * m; T.tinge(m * .8, T.t[5] * .95); g = ((np.abs(d - 222) < 8) | ((np.abs(X - C) < 13) & (np.abs(d - 150) < 46)) | ((np.abs(Y - C) < 13) & (np.abs(d - 150) < 46))) & (T.n2 > .3); T.tinge(g * .72, T.t[6] * 1.35); [T.colonna(C + math.cos(a) * 268, C + math.sin(a) * 268, 9, 20) for a in np.linspace(.2, 2 * math.pi + .2, 9)[:8]]
        elif sc == 7 and ob: [T.cisterna(C + dx, C - 20 + dy, R) for dx, dy, R in ((-112, -70, 74), (74, -96, 60), (8, 92, 66))]; T.tubo((C - 112, C - 90), (C + 74, C - 116), 11); T.tubo((C + 74, C - 116), (C + 8, C + 72), 11); T.tubo((C + 8, C + 72), (-20, C + 140), 11)
        elif sc == 5 and speciale: a = r.uniform(0, 3); [T.tubo((C + math.cos(a) * k * 62 - math.sin(a) * 96, C - 20 + math.sin(a) * k * 62 + math.cos(a) * 96), (C + math.cos(a) * k * 62 + math.sin(a) * 96 * r.uniform(.3, 1), C - 20 + math.sin(a) * k * 62 - math.cos(a) * 96 * r.uniform(.3, 1)), 13, T.t[3] * .85, False) for k in (-2, -1, 0, 1, 2)]; T.tubo((C - math.cos(a) * 190, C - 20 - math.sin(a) * 190), (C + math.cos(a) * 190, C - 20 + math.sin(a) * 190), 19, T.t[3] * .75); T.cratere(C + 60, C + 90, 96)
        elif sc == 2 and ob and max(int(o['v']) for o in t['ob']) >= 2: d = np.hypot(X - C, Y - C + 16); [T.H.__setitem__(slice(None), np.where(d < R, 6 + k * 6, T.H)) for k, R in enumerate((176, 146, 118))]; T.tinge(liscio(2, -2, d - 176) * .7, T.t[5] * 1.08); [T.__setattr__('ink', np.maximum(T.ink, (np.abs(d - q) < 2) * .7)) for q in (176, 146, 118)]; [T.colonna(C + math.cos(a) * 146, C - 16 + math.sin(a) * 146, 15, 42) for a in np.linspace(.3, 2 * math.pi + .3, 9)[:8] if r.random() < .84]; T.colonna(C, C - 16, 30, 52)
        if cop == 1:
            if tema in ('deposito', 'scafo', 'scudi', 'fogne') and r.random() < .55: a = r.uniform(80, 560); (T.tubo((a, -20), (a + r.normal(0, 60), S + 20), r.uniform(12, 20)) if r.random() < .5 else T.tubo((-20, a), (S + 20, a + r.normal(0, 60)), r.uniform(12, 20)))
            q = r.permutation(4)[:2]; [T.edificio(*[(150, 150), (490, 150), (150, 480), (490, 480)][k], r.uniform(170, 235), r.uniform(160, 220), ang, r.uniform(20, 30), 14, int(r.integers(0, 2)), r.uniform(.5, .58)) for k in q[:1 if r.random() < .6 else 2]]; T.pietre(liscio(.55, .75, T.n2), 130, 2, 8)
        elif cop == 2:
            if r.random() < .5: T.edificio(C + r.normal(0, 26), C + r.normal(0, 26) - 10, r.uniform(350, 440), r.uniform(290, 370), ang, r.uniform(26, 36), 17, 3, r.uniform(.4, .46), True, r.random() < .5)
            else: T.edificio(205 + r.normal(0, 16), 205, r.uniform(230, 280), r.uniform(230, 300), ang, 32, 16, 2, .43, True, r.random() < .4); T.edificio(455, 430 + r.normal(0, 16), r.uniform(200, 250), r.uniform(200, 270), ang, 26, 15, 1, .46)
            T.pietre(liscio(.5, .7, T.n2), 220, 2, 10)
        elif cop == 3:
            T.edificio(C + r.normal(0, 14), C - 10 + r.normal(0, 14), r.uniform(470, 530), r.uniform(430, 500), ang, 44, 23, 4, .355, True, r.random() < .35); R = r.uniform(82, 104); d = np.hypot(X - C - 60, Y - C + 40); an = np.abs(d - R) < 11; T.H = np.where(an, 54, T.H); T.col = np.where(an[..., None], T.t[3] * 1.18, T.col); [T.colonna(C + dx, C + dy, 15, 48) for dx, dy in ((-150, -140), (-150, 0), (-150, 130), (150, 140), (10, 150))]; T.pietre(liscio(.45, .68, T.n2), 320, 2, 12)
        else: T.pietre(liscio(.66, .82, T.n2), 60, 2, 7)
    return T.finito()

# Ogni scenario diventa due figure: tutte le tessere in fila, 6 per riga, nell'ordine del catalogo (web/tessere/N.webp), e la mappa intera in piccolo (web/tessere/N-mini.webp)
COLONNE = 6
def lavoro(a):
    sc, t = a; return sc, t['nome'], (tessera(sc, t)[..., ::-1] * 255).astype(np.uint8)
def compone(sc, ordine, fatte):
    righe = -(-len(ordine) // COLONNE); foglio = np.zeros((righe * FIN, COLONNE * FIN, 3), np.uint8)
    for i, t in enumerate(ordine): y, x = i // COLONNE * FIN, i % COLONNE * FIN; foglio[y:y + FIN, x:x + FIN] = fatte[t['n']]
    cv2.imwrite(f"{QUI}/web/tessere/{sc}.webp", foglio, [cv2.IMWRITE_WEBP_QUALITY, 80]); T, g = 88, 3; W, H = max(t['c'] for t in ordine) + 1, max(t['y'] for t in ordine) / 2 + 1; o = np.zeros((int(H * T), W * T, 4), np.uint8)
    for t in ordine: y, x = int(t['y'] / 2 * T), t['c'] * T; o[y:y + T - g, x:x + T - g, :3] = cv2.resize(fatte[t['n']], (T - g, T - g), interpolation=cv2.INTER_AREA); o[y:y + T - g, x:x + T - g, 3] = 255
    cv2.imwrite(f"{QUI}/web/tessere/{sc}-mini.webp", o, [cv2.IMWRITE_WEBP_QUALITY, 72]); return sum(os.path.getsize(f"{QUI}/web/tessere/{sc}{k}.webp") for k in ('', '-mini'))
if __name__ == '__main__':
    cv2.setNumThreads(1); os.makedirs(QUI + '/web/tessere', exist_ok=True); A = [a for a in sys.argv[1:] if not a.startswith('--')]; TUTTI = [s for s in json.load(open(QUI + '/web/dati/scenari.json', encoding='utf8')) if not A or str(s['n']) in A]; cat = {int(s['nome'].split()[0]): s['t'] for s in json.load(open(QUI + '/web/dati/catalogo.json', encoding='utf8'))['scenari']}; fatte = {s['n']: {} for s in TUTTI}
    with Pool(2) as p:
        for sc, nome, im in p.imap_unordered(lavoro, [(s['n'], t) for s in TUTTI for t in s['tessere']], chunksize=2): fatte[sc][nome] = im
    b = sum(compone(s['n'], cat[s['n']], fatte[s['n']]) for s in TUTTI); print(sum(len(v) for v in fatte.values()), 'tessere in', len(TUTTI), 'scenari,', b // 1024, 'KB')
