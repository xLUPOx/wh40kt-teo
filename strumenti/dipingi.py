#!/usr/bin/env python3
# Le quindici mappe. Ogni scenario e' un quadro solo, poi tagliato in tessere: strade, canali e fratture passano da una all'altra.
# Piu' Copertura, piu' rovine: 0 campo aperto, 1 ripari bassi, 2 una casa in rovina, 3 una fortezza o una collina. Il luogo e' quello raccontato dallo scenario book.
# Uso: python3 strumenti/dipingi.py [scenario ...] [--intera CARTELLA]     (--intera: salva il quadro senza tagliarlo, per guardarlo)
import sys, json, os, time
from pittura import *
from pittura import _celle, _corsi
QUI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); FIN = 440; COLONNE = 6

class Mappa(Quadro):
    def __init__(m, n, tt):
        m.n, m.tt = n, {t['n']: t for t in tt}; m.cx = {t['n']: ((t['c'] + .5) * T, (t['y'] / 2 + .5) * T) for t in tt}; super().__init__((max(t['c'] for t in tt) + 1) * T, int((max(t['y'] for t in tt) / 2 + 1) * T), 4100 + n); m.fine = {}
    def p(m, nome, dx=0., dy=0.): x, y = m.cx[nome]; return x + dx * T, y + dy * T
    def u(m, *P): return [(x * T, y * T) for x, y in P]                     # punti in lati di tessera
    def lista(m, cop, salvo=()): return [n for n, t in m.tt.items() if t['cop'] == cop and not t['x'] and not t['h'] and n not in salvo]
    def angolo(m, nome, d=.29, k=None): k = int(m.r.integers(4)) if k is None else k; s = ((-1, -1), (1, -1), (1, 1), (-1, 1))[k]; j = m.r.uniform(-.03, .03, 2); return m.p(nome, s[0] * d + j[0], s[1] * d + j[1])
    # --- scenette, una per tessera
    def casa(m, nome, st, grande=None):
        r = m.r; tetto, ct = st['tetti'][int(r.integers(len(st['tetti'])))]; pv, cp = st['pav'][int(r.integers(len(st['pav'])))]; a = r.choice([0, PI / 2]) + r.normal(0, .07); o = dict(muro=st['muro'], sp=15, alt=38, pav=pv, cpav=cp, tetto=tetto, ctetto=ct)
        if (r.random() < .62) if grande is None else grande: x, y = m.p(nome, r.normal(0, .03), r.normal(0, .03) - .02); m.edificio(x, y, r.uniform(300, 350), r.uniform(235, 285), a, rovina=r.uniform(.36, .43), rtetto=r.uniform(.4, .47), stanze=2, **o)
        else:
            s = r.choice([-1, 1]); m.edificio(*m.p(nome, -.2 * s, -.17), r.uniform(185, 215), r.uniform(200, 235), a, rovina=.4, rtetto=r.uniform(.38, .46), stanze=1, **o); tetto, ct = st['tetti'][int(r.integers(len(st['tetti'])))]; o.update(tetto=tetto, ctetto=ct); m.edificio(*m.p(nome, .21 * s, .19), r.uniform(175, 205), r.uniform(175, 215), a, rovina=.44, rtetto=.5, stanze=1, **o)
        x, y = m.angolo(nome, .37); [m.cassa(x + r.uniform(-24, 24), y + r.uniform(-24, 24), r.uniform(13, 19), c=st.get('casse', '#8a6c45')) for _ in range(int(r.integers(1, 4)))]
    def forte(m, nome, st, **k):
        r = m.r; x, y = m.p(nome, 0, -.015); o = dict(muro=st['muro'], sp=22, alt=52, rovina=.27, pav='cemento', cpav=st['pav'][0][1], stanze=3, tetto='piano', ctetto=st['forte'], rtetto=.32, contraff=True); o.update(k); w, l = o.pop('w', 372), o.pop('l', 340); a = o.pop('a', r.normal(0, .035)); m.edificio(x, y, w, l, a, **o); return x, y, w, l, a
    def torri(m, x, y, w, l, a, R=30, c='#b3a48a', alt=66, tetto=None):
        c_, s_ = math.cos(a), math.sin(a)
        for k, (i, j) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))):
            if k != 2 or m.r.random() < .5: px, py = i * w / 2, j * l / 2; X, Y = x + px * c_ - py * s_, y + px * s_ + py * c_; m.disco(X, Y, R, alt, c); f, d, _ = m.disco(X, Y, R - 7, -7, hx(tetto or c) * .82); f is not None and m.segno(f, (np.abs(d - R + 7) < 1) * .6)
    def muretti(m, nome, st, k=None):
        r = m.r; k = int(r.integers(4)) if k is None else k; x, y = m.angolo(nome, .19, k); pv, cp = st['pav'][int(r.integers(len(st['pav'])))]; m.edificio(x, y, r.uniform(210, 250), r.uniform(180, 215), r.choice([0, PI / 2]) + r.normal(0, .08), muro=st['muro'], sp=12, alt=20, rovina=r.uniform(.5, .56), pav=pv, cpav=cp, stanze=1, finestre=False); return k
    def barricata(m, nome, st, k=None): r = m.r; k = int(r.integers(4)) if k is None else k; x, y = m.angolo(nome, .23, k); a = k * PI / 2 + PI / 4 + PI; b = [(x + math.cos(a + t) * 84 - math.cos(a) * 40, y + math.sin(a + t) * 84 - math.sin(a) * 40) for t in (-1.15, -.5, 0, .5, 1.15)]; m.sacchi(b, 2, st.get('sacchi', '#a08d69')); [m.cassa(x + r.uniform(-34, 34), y + r.uniform(-34, 34), r.uniform(14, 20), c=st.get('casse', '#8a6c45')) for _ in range(3)]
    def ferri(m, nome, st, k=None): r = m.r; x, y = m.angolo(nome, .27, k); [m.barile(x + r.uniform(-34, 34), y + r.uniform(-34, 34), 8, c) for c in r.choice(st.get('barili', ['#7a4a2a', '#5d6248', '#4d5a63']), int(r.integers(3, 6)))]
    def colonne(m, nome, st, k=None):
        r = m.r; x, y = m.angolo(nome, .2, k); a = r.uniform(0, PI); c = hx(st['muro']) * 1.08; m.colonna_caduta(x, y, a, r.uniform(120, 170), 11, c); m.colonna_caduta(x + math.sin(a) * 66, y - math.cos(a) * 66, a + r.normal(0, .3), r.uniform(70, 120), 11, c); x, y = m.angolo(nome, .3); m.colonna(x, y, 13, r.uniform(30, 58), c); m.colonna(x + 58, y + r.uniform(-8, 8), 13, r.uniform(20, 58), c)
    def scogli(m, nome, st, k=None): r = m.r; k = int(r.integers(4)) if k is None else k; x, y = m.angolo(nome, .24, k); m.rocce(x, y, r.uniform(62, 86), st['roccia'], 34); x, y = m.angolo(nome, .3, (k + 2) % 4); m.rocce(x, y, r.uniform(34, 56), st['roccia'], 24)
    def carcassa(m, nome, st, k=None): x, y = m.angolo(nome, .2, k); (m.carro if m.r.random() < .6 else m.camion)(x, y, m.r.uniform(0, 2 * PI), 1.12, st.get('mezzi', '#6a6650'))
    def alberi(m, nome, st, k=None): r = m.r; k = int(r.integers(4)) if k is None else k; [m.albero(*m.angolo(nome, r.uniform(.24, .36), k), r.uniform(30, 48), st.get('chiome', '#5d6237')) for _ in range(3)]; m.albero(*m.angolo(nome, .33, (k + 1) % 4), r.uniform(26, 38), st.get('chiome', '#5d6237'))
    def tronchi(m, nome, st, k=None): r = m.r; [m.albero(*m.angolo(nome, r.uniform(.2, .38)), r.uniform(34, 56), morto=True) for _ in range(3)]
    def carico(m, nome, st, k=None): r = m.r; x, y = m.angolo(nome, .22, k); a = r.uniform(-.2, .2) + r.choice([0, PI / 2]); cc = st['cont']; m.container(x, y, a, cc[int(r.integers(len(cc)))]); m.container(x - math.sin(a) * 56, y + math.cos(a) * 56, a + r.normal(0, .07), cc[int(r.integers(len(cc)))]); x, y = m.angolo(nome, .3); [m.cassa(x + i * 21, y + j * 21, 18, a) for i in range(3) for j in range(2) if r.random() < .7]
    def buche(m, nome, acqua=None, n=None, col='#2c2620'): r = m.r; [m.cratere(*m.p(nome, *r.uniform(-.36, .36, 2)), r.uniform(26, 62), col, acqua if acqua and r.random() < .5 else None) for _ in range(n or int(r.integers(2, 4)))]
    def riempi(m, st, salvo=(), acqua=None):                              # tutte le tessere che non hanno un luogo speciale
        r = m.r; b = st['bassi']; i = int(r.integers(len(b)))
        for n in m.lista(0, salvo): m.buche(n, acqua, col=st.get('buco', '#2c2620')); r.random() < .5 and [m.crepa(*m.p(n, *r.uniform(-.3, .3, 2)), r.uniform(60, 150)) for _ in range(2)]
        for n in m.lista(1, salvo): f = b[i % len(b)]; i += 1; r.random() < .55 and m.buche(n, acqua, 1, st.get('buco', '#2c2620')); k = int(r.integers(4)); getattr(m, f)(n, st, k); g = b[int(r.integers(len(b)))]; r.random() < .5 and g in ('barricata', 'ferri', 'scogli', 'tronchi') and getattr(m, g)(n, st, (k + 2) % 4)
        for n in m.lista(2, salvo): m.casa(n, st)
        for n in m.lista(3, salvo): x, y, w, l, a = m.forte(n, st); m.torri(x, y, w, l, a, c=hx(st['muro']) * 1.05)
    def lume(m, x, y, c=(1., .55, .2), R=3., f=1.): g = m.fin(x, y, R * 3); g is not None and m.emi.__setitem__(g, m.emi[g] + (np.exp(-(np.hypot(*m.loc(g, x, y)) / R) ** 2) * f)[..., None] * np.array(c, F))
    def riga(m, P, larg, c, forza=.8, tratto=None, consumo=.38):         # vernice a terra
        f, d, s = m.lungo(np.asarray(P, float), larg)
        if f is None: return
        k = cop(np.abs(d) - larg / 2) * liscio(consumo, consumo + .12, m.n2[f] * .5 + m.n3[f] * .5) * forza
        if tratto: k = k * ((s % (tratto * 2)) < tratto)
        m.tinta(f, k, c)
    def pericolo(m, P, larg=16):                                          # strisce gialle e nere
        f, d, s = m.lungo(np.asarray(P, float), larg)
        if f is not None: k = cop(np.abs(d) - larg / 2) * liscio(.3, .42, m.n2[f] * .5 + m.n3[f] * .5); m.tinta(f, k * .85, np.where((((s + d) % 24) < 12)[..., None], hx('#c79a2e'), hx('#2a2621')))
    def ponte(m, x, y, a, L, w=64, c='#6c6a62'): f, u, v = m.blocco(x, y, L, w, a, 9, c, 1); f is not None and (m.segno(f, (sd_rett(u, v, L / 2 - 3, w / 2 - 6) < 0) * (np.minimum(u % 9, 9 - u % 9) < 1.2) * .7), [m.tubo([(x + math.cos(a) * -L / 2 - math.sin(a) * g, y + math.sin(a) * -L / 2 + math.cos(a) * g), (x + math.cos(a) * L / 2 - math.sin(a) * g, y + math.sin(a) * L / 2 + math.cos(a) * g)], 2.6, '#8a8475', 9, 0, False) for g in (-w / 2 + 3, w / 2 - 3)])

def polvere(m, dens=.18, c='#cbbf a8'.replace(' ', '')): m.velo = np.maximum(m.velo, liscio(.6, .86, m.rum(330, 4)) * dens); m.velo_c = hx(c)

# ---------------------------------------------------------------- 1. First blood: gallerie di servizio allagate sotto le officine
def s1(m):
    m.terra('#403f37', '#5d5c4f', '#7b7969'); m.cemento(128, 0, '#757365'); m.lastre(32, 0, '#7c7a69', m=liscio(.5, .56, m.n2), sterro=.3)
    can = [m.u((2.4, -.2), (2.45, .5), (1.95, 1.05), (1.5, 1.9), (1.0, 2.6), (.2, 3.05), (-.2, 3.1)), m.u((5.1, -.2), (4.95, .7), (4.5, 1.45), (4.0, 2.2), (3.5, 2.8), (3.2, 3.7))]; mas = np.zeros((m.h, m.w), F)
    for P in can: f, d, s = m.lungo(curva(P), 110); mas[f] = np.maximum(mas[f], cop(np.abs(d) - 56 + (m.n2[f] - .5) * 10, 3)); b = cop(np.abs(np.abs(d) - 66) - 9, 2); m.alza(f, b, 12 + (np.minimum(s % 58, 58 - s % 58) > 1.4) * 1.); m.tinta(f, b, hx('#868a78') * (.9 + .2 * tiri((s / 58).astype(F), (d > 0).astype(F), 3))[..., None]); m.segno(f, b * (np.minimum(s % 58, 58 - s % 58) < 1) * .6)
    m.acqua(mas, '#16211c', '#3c5346', -16, olio=.8, riva=False); poz = liscio(.66, .69, m.rum(230, 4)) * (1 - np.clip(cv2.GaussianBlur(mas, (0, 0), 24) * 3, 0, 1)); m.acqua(poz, '#2a352d', '#55624f', 1.5, onde=.5, olio=.5, riva=False)
    st = dict(muro='#8b8772', forte='#6f7264', tetti=[('lamiera', '#69705f'), ('piano', '#6c6f61')], pav=[('cemento', '#565a4e'), ('piastrelle', '#6c7060')], bassi=['ferri', 'muretti', 'carico', 'barricata'], cont=['#6d4a2f', '#4f5d52', '#5e5b45'], barili=['#7a4a2a', '#8c7a35', '#4b5f55'], casse='#6f6248', sacchi='#8c8466', buco='#1f231f')
    m.riempi(st, ('B2', 'C1', 'D3', 'E2')); m.ponte(*m.p('C1', -.06, .06), .1, 150); m.ponte(*m.p('B2', .05, .12), 1.05 + PI, 150); m.ponte(*m.p('D3', .12, -.12), .75, 150); m.ponte(*m.p('E2', .08, -.1), .6, 150)
    for P, R in (((0, .62), (1.2, .62)), 13), (((3.02, .1), (3.02, 1.2), (3.4, 1.42), (3.98, 1.42)), 15), (((1.98, 1.62), (1.98, 2.9), (2.5, 3.04), (3.1, 3.04)), 13), (((4.94, 2.0), (4.94, 3.05)), 12): m.tubo(m.u(*P), R, '#7b5232', 12, 92, len(P) > 2)
    for x, y in ((1, .5), (3, .5), (4, 2.5), (5, 2.5), (2, 2.45), (4, .5), (1, 1.55)): m.blocco(x * T, y * T, 62, 62, 0, 92, '#8f907f', 3); m.pericolo([(x * T - 31, y * T + 38), (x * T + 31, y * T + 38)], 9)
    for n in m.tt: x, y = m.angolo(n, .4); m.disco(x, y, 5, 30, '#3a3a34'); m.lume(x, y, (1., .62, .24), 4.5, .9)
    m.fine = dict(calda=(1.06, 1.01, .86), cielo=(.9, 1.0, .98), sole=.6, amb=.5)
# ---------------------------------------------------------------- 2. The shrine road: la via dei pellegrini fra due reliquiari
def s2(m):
    m.terra('#665640', '#8a7859', '#ab9973'); m.lastre(27, .04, '#a09071', sterro=.5, var=.2, fuga=.5)
    via = m.u((-.2, 2.62), (.5, 2.52), (1.45, 2.08), (2.2, 1.62), (2.72, 1.72), (3.0, 2.25), (3.28, 2.82), (3.8, 2.96), (4.5, 2.52), (5.4, 2.2), (6.2, 2.15)); m.strada(via, 118, 'lastre', '#b9a985', passo=21)
    m.strada(m.u((1.5, 4.7), (1.95, 3.9), (2.0, 3.1), (1.5, 2.1)), 62, 'terra', '#a38f6b', '#6d5a40'); m.strada(m.u((4.3, 2.6), (4.05, 3.3), (4.1, 4.6)), 60, 'terra', '#a38f6b', '#6d5a40'); m.strada(m.u((3.05, -.2), (3.02, .8), (2.75, 1.7)), 60, 'terra', '#a38f6b', '#6d5a40')
    st = dict(muro='#c2b08a', forte='#a89873', tetti=[('tegole', '#96502f'), ('tegole', '#8a5236'), ('tegole', '#7f5a3c')], pav=[('assi', '#7b6144'), ('piastrelle', '#9a8462')], bassi=['colonne', 'muretti', 'barricata', 'ferri'], casse='#8f6f45', buco='#42341f')
    m.riempi(st, ('C3', 'D2', 'C1', 'D4', 'B1', 'E4'))
    for n, g in (('C3', 1), ('D2', -1)):          # i due reliquiari: cupola di rame, colonnato, statua verso la via
        x, y, w, l, a = m.forte(n, st, w=350, l=310, a=0, rovina=.2, rtetto=.24, contraff=True); m.torri(x, y, w, l, a, 26, '#cdbb93', 70, '#7d8f78'); m.disco(x, y, 98, 8, '#c9b78f'); f, d, a2 = m.disco(x, y, 88, 6, '#5f8a78', 0, 58); m.segno(f, (np.abs(((a2 / (2 * PI) * 12) % 1) - .5) < .02 + 1.2 / (d + 6)) * (d < 88) * .55); m.C[f] *= (1 + .16 * (np.abs(((a2 / (2 * PI) * 12) % 1) - .5) < .06) * (d < 88))[..., None]; m.luc[f] = np.maximum(m.luc[f], cop(d - 88) * .5); m.disco(x, y, 15, 10, '#c79a3a', 0, 12); m.luc[m.fin(x, y, 15)] = .9
    for n in ('C1', 'D4'):
        x, y, w, l, a = m.forte(n, st, w=250, l=280, a=0, rovina=.33, rtetto=.3, sp=17, alt=42, stanze=1, contraff=False); f, d, a2 = m.disco(x, y - 40, 62, 5, '#9a5a35', 0, 36); m.segno(f, (np.abs(((a2 / (2 * PI) * 10) % 1) - .5) < .02 + 1.1 / (d + 6)) * (d < 62) * .5); m.disco(x, y - 40, 9, 9, '#c79a3a', 0, 8); [m.colonna(x + k * 48, y + 172, 11, 50, '#cdbb93') for k in (-2, -1, 1, 2)]
    for n in ('B1', 'E4'): x, y = m.p(n, 0, -.06); m.blocco(x, y, 150, 150, .0, 6, '#b7a581'); m.blocco(x, y, 116, 116, .0, 5, '#c2b18c'); m.statua(x, y, 1.45, '#cbbb98', .5); [m.colonna(x + i * 74, y + j * 74, 9, 44, '#c9b88f') for i in (-1, 1) for j in (-1, 1) if m.r.random() < .8]; m.colonna_caduta(*m.p(n, .02, .36), .1, 150, 11, '#cdbb93')
    m.statua(*m.p('C3', -.02, .41), .92, '#d0c09a', 2.3); m.statua(*m.p('D2', .02, -.42), .92, '#d0c09a', 5.4); m.statua(*m.p('B2', -.24, -.3), .9, '#c4b48f', .3)
    m.tenda(*m.p('C2', -.27, -.32), 118, 34, .5, '#7e3427'); m.tenda(*m.p('D3', -.33, .3), 104, 32, -.7, '#8d3b2b'); m.tenda(*m.p('E3', .2, -.34), 96, 30, .2, '#a8772f'); m.tenda(*m.p('F2', -.3, .33), 90, 30, -.3, '#7e3427')
    C = curva(via, 30)
    for i in range(3, len(C) - 3, 2):             # i lumi votivi lungo la via
        d = C[i + 1] - C[i - 1]; n = np.array([-d[1], d[0]]) / np.hypot(*d)
        for g in (-1, 1): x, y = C[i] + n * g * m.r.uniform(66, 78); [(m.disco(x + a, y + b, 2.6, 8, '#d9cfae'), m.lume(x + a, y + b, (1., .6, .2), 2.6, .9)) for a, b in m.r.normal(0, 7, (int(m.r.integers(1, 4)), 2))]
    polvere(m, .14, '#d8c8a4'); m.fine = dict(calda=(1.12, 1.0, .82), cielo=(.86, .93, 1.1))
# ---------------------------------------------------------------- 3. The bastion: trincee sul crinale
def s3(m):
    m.terra('#463726', '#67533a', '#8f7a58', 14); m.ghiaia(['#8c7b60', '#6a5a44', '#a29070'], 1.2); m.pietre(liscio(.6, .8, m.n2), 500, 3, 11, ['#8c7b60', '#6a5a44']); m.strada(m.u((5.2, 2.6), (4.4, 2.5), (3.6, 2.9), (2.9, 2.6)), 84, 'terra', '#8f7a57', '#4b3c29')
    m.strada(m.u((-.2, 1.9), (.5, 2.2), (1.4, 2.5), (1.9, 2.4)), 64, 'terra', '#836e4d', '#47392a'); m.strada(m.u((3.5, 5.2), (3.7, 4.5), (4.4, 3.6), (5.2, 3.3)), 64, 'terra', '#8a7552', '#4b3c29')
    for n in m.lista(0): m.buche(n, '#4c5148', 4, '#2b2318')
    for n in m.lista(1): m.buche(n, '#4c5148', 2, '#2b2318')
    zz = lambda P, a=26: [(x + (a if i % 2 else -a), y) for i, (x, y) in enumerate(P)]
    m.trincea(zz(m.u((3.1, 1.45), (2.94, 1.75), (3.0, 2.0), (2.84, 2.2), (2.7, 2.36))), 38); m.trincea(zz(m.u((2.72, 2.66), (2.86, 2.95), (2.98, 3.2), (2.96, 3.5), (3.1, 3.8), (3.06, 4.2))), 38); m.trincea([(x, y + (18 if i % 2 else -18)) for i, (x, y) in enumerate(m.u((3.1, 2.02), (3.3, 2.0), (3.6, 2.02), (3.85, 2.05), (4.2, 1.9)))], 34); m.trincea([(x, y + (18 if i % 2 else -18)) for i, (x, y) in enumerate(m.u((3.1, 4.0), (3.35, 4.0), (3.6, 3.96), (3.9, 3.9), (4.3, 3.85)))], 34)
    st = dict(muro='#8f8a78', forte='#7d796a', tetti=[('piano', '#807b6b'), ('tegole', '#6f4a35'), ('lamiera', '#6c6a5a')], pav=[('assi', '#66523a'), ('cemento', '#6d6858')], bassi=['barricata', 'tronchi', 'scogli', 'carcassa', 'muretti'], roccia='#857a63', mezzi='#66644c', casse='#7d6340', sacchi='#a08d67', buco='#2b2318')
    m.riempi(st, ('C3', 'D2', 'D4') + tuple(m.lista(0)))
    x, y = m.p('C3'); f = m.fin(x, y, 170); u, v = m.loc(f, x, y); d = np.hypot(u, v) + (m.n2[f] - .5) * 26; m.H[f] += np.exp(-((d - 128) / 17) ** 2) * 20 - cop(d - 104, 8) * 12; m.tinta(f, cop(d - 108, 9) * .7, '#5a4931'); m.sacchi([(x + math.cos(t) * 122, y + math.sin(t) * 122) for t in np.linspace(.75, 5.5, 22)], 2); m.blocco(x + 8, y, 40, 66, .1, 14, '#6b6a55'); m.tubo([(x - 6, y), (x - 82, y - 6)], 6, '#55564a', 26, 0, False); [m.cassa(x + 58 + i * 20, y + 40 + j * 20, 17, .2) for i in range(2) for j in range(2)]
    for n in ('D2', 'D4'): x, y = m.p(n, .02, -.1); m.edificio(x, y, 176, 132, .04, muro='#97927f', sp=20, alt=30, rovina=.18, tetto='piano', ctetto='#8a8573', rtetto=.12, stanze=0, finestre=False); m.sacchi([(x - 122, y - 66), (x - 134, y), (x - 118, y + 70), (x - 40, y + 104)], 2); m.antenna(x + 132, y + 92, .8, 80)
    m.filo(m.u((2.3, 1.3), (2.42, 1.75), (2.3, 2.1), (2.16, 2.36))); m.filo(m.u((2.12, 2.72), (2.26, 3.1), (2.4, 3.6), (2.3, 4.2))); m.filo(m.u((1.98, 1.1), (2.1, 1.6), (1.98, 2.0), (1.86, 2.3))); m.filo(m.u((1.8, 2.8), (1.98, 3.2), (2.1, 3.7), (2.0, 4.3)))
    polvere(m, .16, '#b9ab8c'); m.fine = dict(calda=(1.08, 1.0, .86), cielo=(.9, .96, 1.04))
# ---------------------------------------------------------------- 4. The astropathic relay: la stazione nel gelo
def s4(m):
    m.terra('#454a50', '#646a70', '#878c91'); m.cemento(118, 0, '#80868b'); m.lastre(34, 0, '#8b9094', m=liscio(.46, .54, m.n2), sterro=.32)
    m.strada(m.u((-.2, 2.55), (.6, 2.5), (1.5, 2.1), (2.5, 2.6), (3.4, 2.1), (4.4, 1.6), (5.2, 1.5)), 90, 'asfalto', '#5c6167', '#b9a24a'); m.strada(m.u((1.5, 3.1), (1.6, 4.0), (2.6, 4.9), (2.6, 5.7)), 74, 'asfalto', '#5c6167', '#b9a24a'); bx, by = m.p('B3')
    for n in ('C2', 'C4', 'D1', 'D3', 'D5'): x, y = m.p(n, 0, -.08); [m.tubo([(bx, by), (bx + (x - bx) * .35 + k * 20, by + (y - by) * .3 - k * 14), (x - 50, y + 20 + k * 11), (x, y + k * 5)], 4.2, c, 3, 0) for k, c in ((0, '#3d4247'), (1, '#56414a'))]
    st = dict(muro='#a4a8a9', forte='#7e8488', tetti=[('lamiera', '#647077'), ('piano', '#7b8185'), ('lamiera', '#77604c')], pav=[('piastrelle', '#80868a'), ('cemento', '#6d7377')], bassi=['carico', 'muretti', 'ferri', 'barricata'], cont=['#5f6f78', '#7d5a42', '#8b8f8a'], barili=['#5c6a72', '#8a6a3a', '#6e4634'], casse='#7c705a', sacchi='#a7a18d', buco='#2c3035')
    m.riempi(st, ('B3', 'C2', 'C4', 'D1', 'D5'))
    for n in ('C2', 'C4', 'D1', 'D5'): x, y = m.p(n, 0, -.1); m.blocco(x, y, 128, 128, .0, 8, '#8f9599'); m.antenna(x, y, 1.15, 120, '#5b6066', 4); m.edificio(*m.p(n, -.27, .24), 118, 96, 0, muro='#a4a8a9', sp=11, alt=30, rovina=.2, tetto='lamiera', ctetto='#657179', rtetto=.2, stanze=0); m.ferri(n, st, 1)
    m.neve(.5); m.disco(bx, by, 178, 9, '#8d9398'); f, d, a = m.disco(bx, by, 150, 7, '#6f767c'); m.segno(f, (np.minimum(np.abs(d - 150), np.abs(d - 112)) < 1.4) * .7 + (np.abs((a / (2 * PI) * 16) % 1 - .5) < .02) * (d > 112) * (d < 150) * .6); [(m.colonna(bx + math.cos(t) * 130, by + math.sin(t) * 130, 11, 62, '#a9aeb1'), m.lume(bx + math.cos(t) * 130, by + math.sin(t) * 130, (.35, .8, 1.), 4, 1.)) for t in np.linspace(0, 2 * PI, 9)[:8]]
    m.disco(bx, by, 74, 16, '#59636b', 0, 26); f, d, a = m.disco(bx, by, 44, 8, '#2c4a5a', 0, 14); m.emi[f] += (np.exp(-(d / 27) ** 2) * .5 + (np.abs(d - 44) < 1.8) * .6)[..., None] * np.array([.3, .78, 1.], F)
    m.fine = dict(calda=(1.03, 1.0, .95), cielo=(.8, .94, 1.2), sole=.62, amb=.5)
# ---------------------------------------------------------------- 5. The fallen lander: nelle distese di cenere
def s5(m):
    m.terra('#6d6255', '#908473', '#b1a591', 12); m.dune(58, 1.15, 2.6); m.dune(17, 1.0, .7, .7); m.ghiaia(['#a39683', '#74695b'], .7)
    sol = m.u((2.45, 6.8), (2.5, 6.0), (2.52, 5.0), (2.62, 4.2), (2.95, 3.5), (3.35, 3.1)); f, d, s = m.lungo(curva(sol), 230); w = 58 + s / 24; a = np.abs(d) + (m.n2[f] - .5) * 50; b = liscio(12, -14, a - w); m.H[f] -= b * 20; o = np.exp(-((a - w - 24) / 20) ** 2); m.H[f] += o * 19; m.tinta(f, b * .72, '#3b332b'); m.tinta(f, np.exp(-(a / (w * 2.1)) ** 2) * .4, '#4a4036'); gr = np.abs((d / 13 + (m.n3[f] - .5) * .6) % 1 - .5) < .16; m.H[f] -= gr * b * 1.6; m.pietre(o, 420, 3, 15, ['#7d7263', '#5d544a'], f=f)
    st = dict(muro='#a1968a', forte='#7f8386', tetti=[('lamiera', '#6f6a62'), ('tegole', '#6e5546')], pav=[('cemento', '#6e665c'), ('assi', '#6a5a48')], bassi=['scogli', 'ferri', 'muretti', 'tronchi'], roccia='#8b7f70', casse='#7a6b52', barili=['#7a4a2a', '#5e6468'], buco='#352d26')
    lam = hx('#8b9092'); rel = [n for n, t in m.tt.items() if n in ('B1', 'B3', 'C2', 'C5', 'C6', 'D1', 'D3')]; m.riempi(st, tuple(rel))
    def scafo(x, y, a, L, W, alt=34, resta=.4):             # un pezzo di scafo: pelle di metallo, ordinate, squarci
        f = m.fin(x, y, L * .75); u, v = m.loc(f, x, y, a); nt = m.rum(80, 3, f=f); e = sd_rett(u, v, L / 2, W / 2, W * .3) + (nt - .5) * 34; pelle = cop(e, 2) * (nt + (tiri((u / 27).astype(F), (v / 27).astype(F), 9) - .5) * .13 > resta); ord_ = cop(e, 2) * (np.abs((u / 34) % 1 - .5) < .1); cil = np.sqrt(np.clip(1 - (v / (W * .54)) ** 2, 0, 1)); m.tinta(f, cop(e - 4, 6), '#241f1c'); m.ink[f] *= 1 - cop(e - 4, 6); m.alza(f, ord_, 5 + alt * .8 * cil); m.tinta(f, ord_, '#5c5148'); m.alza(f, pelle, 6 + alt * cil + tiri((u / 27).astype(F), (v / 27).astype(F), 9) * 2.2); ru = m.rum(44, 4, .6, f=f); m.tinta(f, pelle, lam * (.84 + .3 * tiri((u / 27).astype(F), (v / 27).astype(F), 9))[..., None]); m.tinta(f, pelle * liscio(.52, .74, ru) * .8, '#4c3a2f'); m.segno(f, pelle * (np.minimum(np.minimum(u % 27, 27 - u % 27), np.minimum(v % 27, 27 - v % 27)) < .9) * .5); m.luc[f] = np.maximum(m.luc[f], pelle * .5); return f, u, v
    def bara(x, y, a): m.bruciato(x, y, 44, .4); f, u, v = m.blocco(x, y, 58, 28, a, 14, '#4f7a78', 8); m.segno(f, (np.abs(np.abs(u) - 17) < 1) * (np.abs(v) < 14) * .6); g = cop(sd_rett(u, v, 11, 7, 3)); m.tinta(f, g, '#9fd6cf'); m.emi[f] += (g * .16)[..., None] * np.array([.4, 1., .9], F); m.luc[f] = np.maximum(m.luc[f], cop(sd_rett(u, v, 29, 14, 8)) * .7)
    for n in ('B1', 'B3', 'C2', 'C5', 'C6', 'D1'): (m.casa(n, st, True) if m.tt[n]['cop'] == 2 and n == 'D1' else None); bara(*m.p(n, *{'C5': (.2, .16), 'C6': (-.24, -.05), 'B1': (.12, .1), 'D1': (-.32, .33)}.get(n, (.26, .28))), m.r.uniform(0, 3))
    x, y = m.p('B3', -.03, -.05); scafo(x, y, 2.4, 300, 120, 30); x, y = m.p('C2', -.06, -.05); scafo(x, y, .5, 280, 96, 26); m.scogli('B1', st, 0); scafo(*m.p('C5', -.28, -.2), 1.1, 120, 62, 18); scafo(*m.p('C4', .3, .3), .3, 130, 58, 18)
    x, y = m.p('D3', -.01, -.02); m.bruciato(x, y, 240, .8); f, u, v = scafo(x, y, -.62, 430, 190, 58, .33); [scafo(x + math.cos(-.62 + g * 1.35) * 150, y + math.sin(-.62 + g * 1.35) * 150, -.62 + g * 1.0, 190, 74, 26, .36) for g in (-1, 1)]
    for g in (-1, 0, 1): ex, ey = x - math.cos(-.62) * 196 - math.sin(-.62) * g * -54, y - math.sin(-.62) * 196 + math.cos(-.62) * g * -54; m.disco(ex, ey, 27, 34, '#6b6a68'); f2, d2, _ = m.disco(ex, ey, 19, -12, '#15110f'); m.emi[f2] += (np.exp(-(d2 / 11) ** 2) * .55)[..., None] * np.array([1., .42, .1], F)
    bara(*m.p('D3', .33, .34), .4)
    for n in ('C4', 'D3', 'C5', 'B3'): [m.lume(*m.p(n, *m.r.uniform(-.3, .3, 2)), (1., .4, .1), m.r.uniform(3, 7), .8) for _ in range(5)]
    f = m.TUTTO; X, Y = m.X - x, m.Y - y; t = X * .86 - Y * .5; l = X * .5 + Y * .86; m.velo = np.clip(liscio(.42, .8, m.rum(170, 4)) * np.exp(-(l / (70 + np.clip(t, 0, None) * .34)) ** 2) * liscio(-50, 60, t) * np.exp(-np.clip(t, 0, None) / 640) * .6, 0, .5); m.velo_c = hx('#3c3732'); m.fine = dict(calda=(1.08, 1.0, .88), cielo=(.92, .97, 1.06))
# ---------------------------------------------------------------- 6. The pincer: colonna presa in una gola di zolfo
def s6(m):
    m.terra('#574728', '#80693c', '#a89058', 13); A, B, k, ox, oy = _celle(m.X / 60 + (m.n2 - .5) * 1.2, m.Y / 60 + (m.n3 - .5) * .5, 61, .95); g = (B - A) * 30; m.H += liscio(0, 9, g) * 3 + k * 2.4; m.C *= (1 + (k - .5) * .2)[..., None]; cr = liscio(.44, .62, m.rum(260, 4)); m.tinta(m.TUTTO, cr * .5, hx('#bda95c') * (1 + (k - .5) * .2)[..., None]); m.segno(m.TUTTO, np.clip(1.5 - g, 0, 1) * .4)
    poz = np.zeros((m.h, m.w), F)
    for x, y, R in ((2.42, .42, .3), (1.62, 2.1, .2), (3.62, 1.72, .24), (1.36, 3.2, .2), (3.4, 3.22, .26), (2.72, .72, .15), (3.86, 3.0, .12)): f = m.fin(x * T, y * T, R * T * 1.5); u, v = m.loc(f, x * T, y * T); poz[f] = np.maximum(poz[f], liscio(.02, -.02, np.hypot(u, v * 1.25) / T - R + (m.n2[f] - .5) * .16))
    al = np.clip(cv2.GaussianBlur(poz, (0, 0), 20) * 2, 0, 1); m.tinta(m.TUTTO, al * (1 - poz) * .85, '#d6c67c'); al2 = np.clip(cv2.GaussianBlur(poz, (0, 0), 7) * 2, 0, 1); m.tinta(m.TUTTO, al2 * (1 - poz) * .8, '#b8622c'); m.acqua(poz, '#2a625c', '#86ad92', -5, onde=.6, riva=False)
    m.strada(m.u((-.2, 2.62), (.6, 2.55), (1.6, 2.72), (2.5, 2.5), (3.4, 2.42), (4.4, 2.6), (5.2, 2.5)), 96, 'terra', '#a98d4c', '#5d4724')
    st = dict(muro='#9a8150', forte='#8c7a55', tetti=[('lamiera', '#7a6a48')], pav=[('cemento', '#7a6742')], bassi=['scogli', 'scogli', 'tronchi'], roccia='#a07a45', mezzi='#70694c', casse='#6d5230', sacchi='#77725c', buco='#3f2f17')
    par = liscio(.36, -.05, np.minimum(m.Y / T - .34 * liscio(.7, 1.5, np.abs(m.X / T - 2.5)), m.h / T - m.Y / T - .5 * liscio(.7, 1.4, np.abs(m.X / T - 2.5)) + .1) + (m.rum(210, 4) - .5) * .5)      # le pareti della gola, sopra e sotto
    lv = np.floor(par * 4) / 4; m.H += lv * 88; m.tinta(m.TUTTO, (par > .25) * .85, hx('#8a6340') * (.86 + .3 * lv + (m.n3 - .5) * .2)[..., None]); e = np.abs(par * 4 % 1 - .02) < .05; m.segno(m.TUTTO, e * (par > .2) * .4)
    for n in m.lista(1, ('A2', 'E2')) + m.lista(0): m.buche(n, None, 1, '#3f2f17')
    for n in m.lista(1, ('A2', 'E2')): m.scogli(n, st)
    for n in ('A2', 'E2'): g = -1 if n == 'A2' else 1; m.barricata(n, st, 0 if g > 0 else 1); m.barricata(n, st, 3 if g > 0 else 2)
    for n in ('A3', 'B1', 'D4', 'E1'): r = m.r; [m.rocce(*m.p(n, *r.uniform(-.24, .24, 2)), r.uniform(80, 120), '#a57c46', 48) for _ in range(3)]; m.rocce(*m.p(n, .02, -.02), 150, '#ad854d', 62)
    for n, dx, dy, a, k in (('C2', -.27, .0, .12, 1), ('C2', .12, -.1, .5, 1), ('C2', .3, .22, -.4, 0), ('C2', -.1, .3, 1.9, 0), ('B3', .05, -.22, .2, 0), ('D2', -.05, .4, -.25, 1), ('B2', .3, .3, 2.7, 0)): (m.carro if k else m.camion)(*m.p(n, dx, dy), a, 1.28, '#6f6a4e')
    for n, dx, dy in (('C2', .12, -.1), ('C2', -.1, .3), ('D2', -.05, .4)): [m.lume(*m.p(n, dx + m.r.normal(0, .03), dy + m.r.normal(0, .03)), (1., .45, .12), m.r.uniform(4, 9), .9) for _ in range(4)]
    m.velo = np.maximum(m.velo, liscio(.56, .84, m.rum(260, 4)) * .26 * (.4 + al)); m.velo_c = hx('#e3d79a'); m.fine = dict(calda=(1.08, 1.0, .84), cielo=(.94, .98, 1.0), satura=.84)
# ---------------------------------------------------------------- 7. Raid on the promethium depot: un canale di promethium taglia il deposito
def s7(m):
    m.terra('#4a4640', '#6b655c', '#8e877b'); m.cemento(142, 0, '#87817a'); m.lastre(38, 0, '#8b8478', m=liscio(.52, .58, m.n2), sterro=.3)
    can = curva(m.u((3.42, -.3), (3.55, .8), (3.44, 1.8), (3.56, 2.8), (3.46, 3.8), (3.5, 5.3))); f, d, s = m.lungo(can, 250); w = 128; mas = np.zeros((m.h, m.w), F); mas[f] = cop(np.abs(d) - w + (m.n2[f] - .5) * 34, 3); b = np.exp(-((np.abs(d) - w - 16) / 11) ** 2); k = tiri((s / 40).astype(F), (d > 0).astype(F), 3); viva = k + (m.n2[f] - .5) * .5 > .24; m.H[f] += b * 12 * viva; m.tinta(f, b * viva, hx('#a19a8b') * (.88 + .2 * k)[..., None]); m.tinta(f, np.exp(-((np.abs(d) - w) / 46) ** 2) * .5, '#2b241c')
    m.acqua(mas, '#241710', '#7a4519', -14, olio=.75, riva=False)
    for P in (((-.2, 3.9), (.9, 3.4), (1.7, 2.3), (2.0, .9), (2.0, -.2)), ((7.2, 3.6), (6.1, 3.3), (5.0, 2.7), (4.9, 1.2), (5.3, -.2)), ((1.6, 2.5), (2.4, 3.1), (3.0, 3.3)), ((4.1, 3.4), (4.8, 3.1), (5.1, 2.8))): m.strada(m.u(*P), 86, 'asfalto', '#55524e', '#c0a14a')
    st = dict(muro='#a39a87', forte='#847e70', tetti=[('lamiera', '#8d6a45'), ('lamiera', '#6d6f68'), ('piano', '#7f7a6e')], pav=[('cemento', '#68635a'), ('piastrelle', '#7f786c')], bassi=['ferri', 'carico', 'barricata', 'muretti'], cont=['#a4552b', '#6c7060', '#8b7a45'], barili=['#a4552b', '#a4552b', '#6c7060'], casse='#85693f', buco='#292420')
    m.riempi(st, ('C1', 'C3', 'F2', 'D1', 'D2', 'D3', 'F3'))
    def serbatoi(n, L): [m.cisterna(*m.p(n, dx, dy), R, c) for dx, dy, R, c in L]
    m.tubo(m.u((2.2, .3), (2.2, 2.2), (2.6, 2.55)), 9, '#9c5a30', 12, 84); m.tubo(m.u((2.82, 2.32), (3.5, 2.3), (4.4, 2.1), (5.2, 2.0)), 12, '#a4552b', 24, 96); m.tubo(m.u((2.82, 2.4), (3.5, 2.4), (4.4, 2.24), (5.2, 2.12)), 8, '#87806f', 24, 96); m.tubo(m.u((5.8, 1.7), (6.3, 1.2), (6.35, .2)), 9, '#9c5a30', 12, 84)
    serbatoi('C1', ((-.2, -.2, 78, '#a4562c'), (.2, -.13, 66, '#b0835a'), (-.06, .2, 72, '#a4562c'))); serbatoi('C3', ((.18, -.2, 74, '#b0835a'), (-.2, -.06, 80, '#a4562c'), (.16, .17, 62, '#a4562c')))
    x, y, w, l, a = m.forte('F2', st, w=330, l=300, a=0); m.torri(x, y, w, l, a, 27, '#ab9f8a'); m.cisterna(x - 60, y - 46, 60, '#a4562c', 24); m.cisterna(x + 74, y + 40, 48, '#b0835a', 22); m.tubo([(x - 60, y - 46), (x + 20, y + 10), (x + 74, y + 40)], 8, '#87806f', 16, 40)
    x, y = m.p('F3', 0, -.06); m.edificio(x, y, 190, 150, 0, muro='#a39a87', sp=12, alt=30, rovina=.4, tetto='lamiera', ctetto='#8d6a45', rtetto=.42, stanze=1); m.ferri('F3', st, 3)
    for y, a in ((2.05, .1), (3.06, -.1)): m.ponte(*m.u((3.5, y + .33))[0], a, 330, 70, '#77736a')
    m.pericolo(m.u((3.12, 2.18), (3.12, 2.58)), 14); m.pericolo(m.u((3.9, 2.18), (3.9, 2.58)), 14)
    m.lume(*m.p('D1', .1, -.1), (1., .45, .1), 9, .9); [m.lume(*m.p('D3', *m.r.uniform(-.2, .2, 2)), (1., .42, .1), m.r.uniform(4, 10), .9) for _ in range(6)]; [m.lume(*m.p('D1', *m.r.uniform(-.18, .18, 2)), (1., .42, .1), m.r.uniform(4, 9), .8) for _ in range(5)]
    polvere(m, .12, '#8f8878'); m.fine = dict(calda=(1.1, 1.0, .86), cielo=(.9, .95, 1.06))
# ---------------------------------------------------------------- 8. The shield generators: la batteria degli scudi
def s8(m):
    m.terra('#3d474b', '#5a676c', '#7d8a8e'); m.piastre(88, 0, '#73828a'); m.lastre(36, 0, '#7c878b', m=liscio(.56, .6, m.n2), sterro=.3); gen = {'D1': 1, 'B1': 1, 'D3': 1.42, 'F1': 1, 'D5': 1}; cx, cy = m.p('D3')
    for n in ('D1', 'B1', 'F1', 'D5'):            # condotti luminosi verso il generatore grande
        x, y = m.p(n); f, d, s = m.lungo([(x, y), (cx, cy)], 34); k = cop(np.abs(d) - 22); m.alza(f, k, 2.); m.tinta(f, k, '#414d53'); b = cop(np.abs(np.abs(d) - 22) - 5); m.alza(f, b, 11); m.tinta(f, b, '#8b979b'); m.segno(f, k * ((s % 30) < 1.6) * .6); l = cop(np.abs(np.abs(d) - 8) - 1.6); m.emi[f] += (l * (.35 + .3 * np.sin(s / 34)))[..., None] * np.array([.2, .72, .95], F)
    st = dict(muro='#98a2a4', forte='#76858a', tetti=[('piano', '#6f7e84'), ('lamiera', '#5f7077')], pav=[('cemento', '#59666b'), ('piastrelle', '#6f7c80')], bassi=['muretti', 'carico', 'ferri', 'barricata'], cont=['#5d7078', '#8b7638', '#6c6256'], barili=['#5d7078', '#8b7638'], casse='#75705f', sacchi='#96947f', buco='#22292c')
    m.riempi(st, tuple(gen))
    for n, z in gen.items():
        x, y = m.p(n, 0, -.02); R = 152 * z; m.disco(x, y, R, 8, '#84929a'); f, d, a = m.disco(x, y, R * .86, 5, '#5f6d74'); m.segno(f, (np.minimum(np.abs(d - R * .86), np.abs(d - R * .6)) < 1.3) * .6 + (np.abs((a / (2 * PI) * 24) % 1 - .5) < .03) * (d > R * .6) * (d < R * .86) * .5); f2, u, v = m.fin(x, y, R), *m.loc(m.fin(x, y, R), x, y)
        for t in np.linspace(0, 2 * PI, 7)[:6] + .52: m.blocco(x + math.cos(t) * R * .72, y + math.sin(t) * R * .72, 30 * z, 44 * z, t, 34, '#8d9a9e'); m.lume(x + math.cos(t) * R * .72, y + math.sin(t) * R * .72, (.25, .8, 1.), 4 * z, .9)
        for q_, al, c in ((.5, 14, '#4b585e'), (.4, 10, '#7f8d92')): m.disco(x, y, R * q_, al, c)
        f, d, a = m.disco(x, y, R * .3, 8, '#2b5666', 0, R * .22); m.luc[f] = np.maximum(m.luc[f], cop(d - R * .3)); m.emi[f] += (np.exp(-(d / (R * .2)) ** 2) * .62 + (np.abs(d - R * .3) < 2) * .5)[..., None] * np.array([.28, .8, 1.], F); m.pericolo([(x + math.cos(t) * R * .95, y + math.sin(t) * R * .95) for t in np.linspace(0, 2 * PI, 60)], 9)
    for x, y in ((2.98, 1.5), (4.02, 1.5), (2.98, 3.5), (4.02, 3.5)): m.blocco(x * T, y * T, 50, 50, .78, 74, '#93a0a4')
    m.fine = dict(calda=(1.02, 1.0, .94), cielo=(.82, .98, 1.16), sole=.58, amb=.5)
# ---------------------------------------------------------------- 9. Evacuation of Landing Pad Sigma: la pista dell'astroporto
def s9(m):
    m.terra('#55534c', '#77746b', '#9b978c'); m.cemento(170, 0, '#96938a'); [m.crepa(*m.r.uniform(0, 1, 2) * [m.w, m.h], m.r.uniform(120, 320)) for _ in range(26)]
    for P in (((-.2, 2.0), (1.2, 2.2), (2.5, 2.5)), ((-.2, 3.0), (1.2, 2.9), (2.5, 2.5)), ((2.5, 2.5), (2.6, 3.6), (1.5, 4.2)), ((2.5, 2.5), (3.6, 2.3), (5.2, 1.9))): m.riga(curva(m.u(*P)), 8, '#c9a53c', .85); m.riga(curva(m.u(*[(x, y + .1) for x, y in P])), 3, '#ddd6c4', .7, 20)
    st = dict(muro='#b0aa9b', forte='#8f8b80', tetti=[('piano', '#8d897e'), ('lamiera', '#7d8078'), ('lamiera', '#8b6a44')], pav=[('cemento', '#75726a'), ('piastrelle', '#8b877c')], bassi=['carico', 'barricata', 'ferri', 'carico'], cont=['#9a5a2c', '#5f6b52', '#546672', '#8f8a7c'], barili=['#9a5a2c', '#8f7a35'], casse='#87704a', buco='#2b2925')
    m.riempi(st, ('C2', 'D2', 'D4', 'E2')); x, y = m.p('C2'); m.disco(x, y, 236, 9, '#a19d92'); f, d, a = m.disco(x, y, 222, 3, '#6d6b64')
    for R, w, c in ((206, 12, '#c9a53c'), (118, 7, '#e0d9c6'), (178, 3, '#e0d9c6')): m.tinta(f, cop(np.abs(d - R) - w / 2) * liscio(.26, .36, m.n2[f] * .5 + m.n3[f] * .5) * .92, c)
    u, v = m.loc(f, x, y); m.tinta(f, cop(np.minimum(np.minimum(sd_rett(np.abs(u) - 40, v, 9, 62), sd_rett(u, v, 40, 9)), 99)) * liscio(.24, .34, m.n2[f]) * .9, '#e0d9c6'); m.bruciato(x - 6, y + 4, 96, .3); [m.lume(x + math.cos(t) * 222, y + math.sin(t) * 222, (1., .75, .3) if k % 2 else (1., .25, .15), 4, 1.) for k, t in enumerate(np.linspace(0, 2 * PI, 17)[:16])]
    for a_, b_ in ((.02, .72), (1.02, 1.62), (2.38, 3.62), (4.38, 5.2)): m.edificio(3.02 * T, (a_ + b_) / 2 * T, 30, (b_ - a_) * T, 0, muro='#aaa494', sp=24, alt=46, rovina=.3, stanze=0, finestre=False, pav='c', cpav='#8c887c')          # il muro di cinta
    for n in ('D2', 'D4'): x, y = m.p(n, -.2, -.02); [m.edificio(x - 60, y + g * 118, 104, 82, 0, muro='#b0aa9b', sp=16, alt=60, rovina=.16, tetto='piano', ctetto='#918d82', rtetto=.1, stanze=0) for g in (-1, 1)]; m.pericolo([(x - 60, y - 74), (x - 60, y + 74)], 24); m.carico(n, st, 1); m.barricata(n, st, 2)
    x, y, w, l, a = m.forte('E2', st, w=350, l=330, a=0); m.torri(x, y, w, l, a, 30, '#b5af9f'); m.disco(x, y, 76, 12, '#a49f92'); m.disco(x, y, 52, 16, '#5f6d70', 0, 14); m.luc[m.fin(x, y, 50)] = .7; m.antenna(x + 104, y - 96, .7, 70)
    x, y = m.p('A2', .16, .08); f, u, v = m.fin(x, y, 170), *m.loc(m.fin(x, y, 170), x, y, .35)      # un trasporto fermo
    for d, h, c in ((sd_rett(u + 8, v, 34, 128, 12), 16, '#6d725f'), (sd_rett(u, v, 104, 30, 22), 30, '#7f846e'), (sd_rett(u + 88, v, 20, 62, 8), 34, '#6d725f'), (np.hypot(u - 78, v) - 15, 36, '#2f3a3c')): k = cop(d); m.alza(f, k, h + 8); m.tinta(f, k, c); m.ink[f] *= 1 - k; m.segno(f, np.exp(-(d / 1.2) ** 2) * .55)
    m.segno(f, cop(sd_rett(u, v, 100, 28)) * (np.abs((u / 26) % 1 - .5) < .03) * .5); [m.disco(x + math.cos(.35) * -8 - math.sin(.35) * g, y + math.sin(.35) * -8 + math.cos(.35) * g, 15, 6, '#3b3d36') for g in (-92, 92)]
    polvere(m, .16, '#d9d0bb'); m.fine = dict(calda=(1.12, 1.0, .84), cielo=(.86, .94, 1.1))
# ---------------------------------------------------------------- 10. The rift: una frattura in mezzo alla piazza
def s10(m):
    m.terra('#5d4f4c', '#827069', '#a6948a'); X, Y = m.X - 3.0 * T, m.Y - 2.25 * T; R = np.hypot(X, Y) / T; an = np.arctan2(Y, X); fa = np.floor(R / .11); m.lastre(1, 0, '#ab9a8d', U=(an / (2 * PI) * np.maximum(6, np.floor(R * 26))).astype(F), V=(R / .11).astype(F), sterro=.24, var=.22, fuga=.6) if False else None
    k, d = _corsi((an / (2 * PI) * (8 * np.maximum(1, fa))).astype(F), (R / .11).astype(F), 77, 1., 1.2); d = np.minimum(d, 1) * .11 * T; g = 1 - liscio(.8, 3.6, d); vivo = liscio(.2, .28, m.n2 * .6 + k * .4); m.tinta(m.TUTTO, vivo * .9, hx('#ab9d88') * (1 + (k - .5) * .2)[..., None]); m.H += vivo * (2 + k * 2.4 - g * 2.6); m.segno(m.TUTTO, g * vivo * .42); m.C *= (1 - g * .2 * vivo)[..., None]
    for r_, w, c in ((1.2, .05, '#7c5a4a'), (1.33, .02, '#d2c3ad'), (2.1, .055, '#7c5a4a'), (2.24, .02, '#d2c3ad')): m.tinta(m.TUTTO, cop((np.abs(R - r_) - w) * T) * liscio(.32, .44, m.n2 * .5 + m.n3 * .5) * .8, c)
    rg = (np.abs((an / (2 * PI) * 16) % 1 - .5) * 2 * PI / 16 * R * T < 7) * (R > 1.33) * (R < 2.1); m.tinta(m.TUTTO, rg * liscio(.32, .44, m.n2 * .5 + m.n3 * .5) * .6, '#7c5a4a')
    st = dict(muro='#b9a898', forte='#978679', tetti=[('tegole', '#6d4a4a'), ('piano', '#8f7f74'), ('tegole', '#7b5a48')], pav=[('piastrelle', '#8f7d70'), ('assi', '#6a5344')], bassi=['colonne', 'muretti', 'ferri', 'colonne'], casse='#7d6248', buco='#332725')
    m.riempi(st, ('C2',))
    # la frattura: attraversa D2 e C3, le crepe arrivano ai vicini
    P = m.u((3.92, 1.36), (3.66, 1.82), (3.3, 2.12), (2.98, 2.26), (2.7, 2.42), (2.4, 2.62), (2.1, 3.1)); f, d, s = m.lungo(curva(P), 330); L = s.max(); t = s / L; w = 178 * np.clip(np.sin(np.clip(t, 0, 1) * PI), 0, 1) ** .55 + 4; e = np.abs(d) - w + (m.rum(90, 4, f=f) - .5) * 110 + (m.n3[f] - .5) * 20; k = cop(e, 3); m.ink[f] *= 1 - k; m.luc[f] *= 1 - k
    for j, (c, al) in enumerate((('#6b5650', -16), ('#4d3a3e', -44), ('#33232d', -80), ('#1c0f1c', -120))): q2 = cop(e + j * 24 + (m.n2[f] - .5) * 26 * j, 3); m.alza(f, q2, al + (m.n3[f] - .5) * 8); m.tinta(f, q2, hx(c) * (.85 + .3 * m.n2[f])[..., None])
    prof = liscio(-66, -150, e); ven = liscio(.52, .66, m.rum(70, 4, f=f)); fil = np.exp(-((m.rum(120, 5, .62, f=f) - .5) / .028) ** 2); m.emi[f] += (prof * (.07 + .2 * ven + .5 * fil))[..., None] * np.array([.7, .26, .86], F); m.emi[f] += (np.exp(-((e + 70) / 8) ** 2) * .16 * k)[..., None] * np.array([.8, .3, .85], F)
    for x, y, a in ((3.95, 1.3, -1.1), (2.06, 3.16, 2.0), (3.4, 1.7, -2.2), (2.7, 2.8, 1.2), (3.6, 2.3, .4), (2.2, 2.3, 3.6)): m.crepa(x * T, y * T, 230, a, 3.4)
    x, y = m.p('C2', 0, -.06); m.disco(x, y, 142, 7, '#b5a494'); f, d, a = m.disco(x, y, 124, 5, '#8c7a6e'); m.segno(f, (np.minimum(np.abs(d - 124), np.abs(d - 84)) < 1.4) * .6); st_ = np.minimum.reduce([np.abs((m.X[f] - x) * math.cos(t) + (m.Y[f] - y) * math.sin(t) - 42) for t in np.linspace(0, 2 * PI, 4)[:3]]); m.emi[f] += ((st_ < 2.2) * (d < 84) * .4 + (np.abs(d - 104) < 2) * .4)[..., None] * np.array([.86, .25, .8], F); [m.blocco(x + math.cos(t) * 104, y + math.sin(t) * 104, 24, 24, t, 74, '#5c4a4a') for t in np.linspace(.3, 2 * PI + .3, 7)[:6]]
    for n, dx, dy in (('B1', .1, -.12), ('B3', -.12, .1), ('C4', -.24, -.24), ('D3', .12, .1), ('E2', .06, -.1), ('E3', .26, .26), ('A3', -.24, .24), ('C5', .24, -.24), ('E1', -.26, -.2)):      # le nove campane
        x, y = m.p(n, dx, dy); m.blocco(x, y, 86, 86, .2, 7, '#a7968a'); f, d, a = m.disco(x, y, 33, 16, '#8a6a34', 0, 20); m.luc[f] = np.maximum(m.luc[f], cop(d - 33) * .9); m.segno(f, (np.minimum(np.abs(d - 33), np.minimum(np.abs(d - 24), np.abs(d - 11))) < 1) * .5); [m.colonna(x + i * 36, y + j * 36, 6, 40, '#6a5647', False) for i in (-1, 1) for j in (-1, 1)]
    m.fine = dict(calda=(1.09, 1.0, .88), cielo=(.94, .94, 1.08), sole=.64)
# ---------------------------------------------------------------- 11. The drifting hulk: i ponti di carico, aperti sul vuoto
def s11(m):
    m.terra('#3b3f42', '#565c60', '#767d80'); m.piastre(96, 0, '#727a7e'); m.piastre(44, PI / 2, '#666e72', m=liscio(.55, .58, m.n2), chiodi=False)
    for x in range(1, 7): m.riga(m.u((x, 0), (x, 5)), 10, '#8a7a3c', .5, 34)
    st = dict(muro='#828c92', forte='#646f76', tetti=[('piano', '#626d74'), ('lamiera', '#59656d')], pav=[('cemento', '#4d565c'), ('piastrelle', '#5b656b')], bassi=['carico', 'ferri', 'carico', 'muretti'], cont=['#8c4b2a', '#4e6470', '#6e7050', '#7a7f80'], barili=['#8c4b2a', '#4e6470', '#8b7638'], casse='#6f6a58', buco='#14181b')
    m.riempi(st, ('C3', 'E3'))
    for n in ('C3', 'E3'):
        x, y, w, l, a = m.forte(n, st, w=400, l=380, a=0, tetto=None, rovina=.2, stanze=0, contraff=True, pav='cemento'); m.pericolo([(x - 160, y - 150), (x + 160, y - 150), (x + 160, y + 150), (x - 160, y + 150), (x - 160, y - 150)], 12); cc = st['cont']
        for j in range(3): [m.container(x + i * 122 - 61, y - 92 + j * 92, m.r.normal(0, .03), cc[int(m.r.integers(4))], 112, 46, 30) for i in range(2) if m.r.random() < .92]; m.r.random() < .8 and m.container(x + m.r.uniform(-40, 40), y - 92 + j * 92, m.r.normal(0, .05), cc[int(m.r.integers(4))], 108, 42, 26)
    for n in ('C2', 'E4'):                        # le brecce: lamiere strappate, poi le stelle
        x, y = m.p(n); f = m.fin(x, y, 300); u, v = m.loc(f, x, y); a = np.arctan2(v, u); an_ = m.rum(60, 4, f=f); e = np.maximum(np.abs(u) * .96, np.abs(v)) * .7 + np.hypot(u, v) * .3 - 196 + (m.rum(130, 3, f=f) - .5) * 80 + (np.abs((a * 2.4 + np.sin(a * 2 + x) * .8 + np.sin(a * 5) * .35) % 1 - .5) - .25) * 96 + (np.abs((a * 6.1 + np.sin(a * 3) * 1.1) % 1 - .5) - .25) * 34; k = cop(e, 2); orlo = np.exp(-((e - 12) / 13) ** 2); m.H[f] += orlo * 26; m.tinta(f, orlo * .8, '#7f8a90'); m.tinta(f, np.exp(-((e - 34) / 24) ** 2) * .5, '#23282c'); m.alza(f, k, -30); m.tinta(f, k, '#3a4248'); m.ink[f] *= 1 - k; k2 = cop(e + 26 + (an_ - .5) * 34, 2); m.alza(f, k2, -70); m.tinta(f, k2, '#1f262b'); k3 = cop(e + 48 + (an_ - .5) * 50, 2); m.alza(f, k3, -110); m.tinta(f, k3, '#05070c'); m.luc[f] *= 1 - k
        ne = liscio(.5, .8, m.rum(190, 4, f=f)) * k3; m.emi[f] += (ne * .13)[..., None] * np.array([.35, .5, 1.], F); r = np.random.default_rng(n == 'C2'); H_, W_ = k3.shape
        for _ in range(190): i, j = int(r.integers(H_)), int(r.integers(W_)); k3[i, j] > .9 and m.lume(m.X[f][i, j], m.Y[f][i, j], (.8, .9, 1.), r.uniform(.7, 1.9), r.uniform(.3, 1.2))
    for n in m.tt:
        if not m.tt[n]['x']: x, y = m.angolo(n, .42); m.disco(x, y, 5, 26, '#2e3438'); m.lume(x, y, (1., .22, .12), 4, .9)
    for P, R in (((1.02, .4), (1.02, 1.5), (.98, 2.6)), 12), (((5.98, .8), (6.0, 2.2), (6.02, 3.6)), 12), (((3.0, 3.1), (3.0, 4.4)), 11), (((4.02, .3), (4.02, 1.6)), 11): m.tubo(m.u(*P), R, '#6f5a42', 12, 88)
    m.fine = dict(calda=(1.04, 1.0, .95), cielo=(.9, .98, 1.1), sole=.6, amb=.48)
# ---------------------------------------------------------------- 12. The spire gates: case crollate davanti alle porte della guglia
def s12(m):
    m.terra('#4f474a', '#72686b', '#978c8c'); m.lastre(34, .02, '#908686', sterro=.42, var=.22)
    via = m.u((3.5, -.3), (3.46, .8), (3.55, 1.6), (3.46, 2.4), (3.52, 3.4), (3.5, 5.3)); m.strada(via, 150, 'lastre', '#aca09c', passo=25); m.strada(m.u((-.2, 2.6), (1.2, 2.4), (2.0, 2.8), (3.4, 2.5), (4.9, 2.8), (6.0, 2.4), (7.2, 2.1)), 76, 'asfalto', '#625a5d', '#b8a48a')
    st = dict(muro='#a89c98', forte='#837878', tetti=[('piano', '#857a79'), ('tegole', '#6b4c48'), ('lamiera', '#766c69')], pav=[('piastrelle', '#7d7270'), ('cemento', '#6a6060'), ('assi', '#63504a')], bassi=['muretti', 'colonne', 'barricata', 'carcassa', 'muretti'], mezzi='#6d6862', casse='#7a644c', roccia='#8d8280', buco='#2b2526')
    porte = [n for n, t in m.tt.items() if t['pt'] and not t['h'] and t['cop'] == 1]; m.riempi(st, tuple(porte) + ('D2', 'D3')); m.pietre(liscio(.5, .74, m.n2), 1500, 2, 9, ['#9b908c', '#7c7170'])
    for n in ('C2', 'E3'): x, y = m.p(n, 0, -.02); m.altura(x, y, 214, '#968a86', 3, 24, '#b3a8a2'); m.edificio(x - 10, y - 14, 170, 140, .3, muro='#b2a7a2', sp=13, alt=26, rovina=.5, pav='piastrelle', cpav='#8a7f7b', stanze=1); [m.tubo([(x + a, y + b), (x + a + c, y + b + d)], 3, '#5e3f31', 12, 0, False) for a, b, c, d in m.r.uniform(-120, 120, (9, 4)) * [1, 1, .4, .4]]; m.pietre(np.exp(-(np.hypot(m.X - x, m.Y - y) / 190) ** 2)[m.fin(x, y, 240)], 260, 4, 17, ['#a89d98', '#857a78', '#6f5148'], f=m.fin(x, y, 240))
    for n in porte: x, y = m.p(n, 0, -.06); [m.edificio(x + g * 104, y, 96, 168, 0, muro='#b5aaa5', sp=17, alt=64, rovina=.2, tetto='piano', ctetto='#8b807e', rtetto=.2, stanze=0) for g in (-1, 1)]; m.blocco(x, y - 4, 116, 46, 0, 70, '#a99e99'); m.pericolo([(x - 56, y + 30), (x + 56, y + 30)], 10); m.statua(x, y - 4, .8, '#c1b6b0', .8, 40)
    for n in ('D2', 'D3'): g = -1 if n == 'D2' else 1; m.casa(n, st, False) if False else None; [m.edificio(*m.p(n, s_ * .33, 0), 132, 380, 0, muro='#b0a5a0', sp=15, alt=42, rovina=.4, tetto='piano', ctetto='#857a79', rtetto=.46, stanze=2) for s_ in (-1, 1)]; m.statua(*m.p(n, -.02, .0), 1.1, '#c1b6b0', .4)
    m.tenda(*m.p('D1', .1, .2), 130, 36, 1.3, '#6b3a3f'); m.tenda(*m.p('E2', -.2, -.1), 110, 34, .3, '#7d6a3a'); m.tenda(*m.p('C1', .1, .1), 110, 34, -.5, '#6b3a3f')
    polvere(m, .2, '#bcb0a8'); m.fine = dict(calda=(1.08, .99, .9), cielo=(.92, .94, 1.08))
# ---------------------------------------------------------------- 13. The twin heights: campi e due alture con i ripetitori
def s13(m):
    m.terra('#5a5632', '#7b7646', '#9d965f', 10); er = m.rum(9, 2, .6); m.H += er * 1.6; m.C *= (1 + (er - .5) * .22)[..., None]; m.ghiaia(['#8f875f', '#6d6842'], .35)
    r = m.r
    for x, y, w, l, a, c1, c2, p in ((.5, .9, 400, 330, .1, '#b59a4c', '#8b7436', 12), (.55, 2.0, 460, 360, .02, '#6f7a3c', '#525b2e', 16), (.5, 3.1, 430, 380, -.12, '#a88c4a', '#7f6833', 13), (1.55, 4.0, 420, 380, .08, '#7d8344', '#5d6331', 15), (5.4, 1.0, 420, 380, -.06, '#b8a052', '#8e7a3a', 12), (5.5, 2.1, 420, 380, .06, '#747d3e', '#565e2f', 16), (5.45, 3.2, 420, 400, .12, '#ab9150', '#836c36', 13), (4.5, 3.6, 380, 330, -.05, '#747d3e', '#565e2f', 15), (1.5, .8, 400, 340, -.04, '#747d3e', '#5b6331', 15), (4.45, .4, 400, 330, .05, '#a98f4c', '#806b35', 13), (2.45, .4, 400, 330, .0, '#7d8344', '#5d6331', 15), (3.5, 4.1, 400, 330, .04, '#b59a4c', '#8b7436', 12)): m.campo(x * T, y * T, w, l, a, c1, c2, p)
    let = m.u((-.2, 2.2), (.7, 2.4), (1.5, 2.05), (2.4, 2.45), (3.4, 2.05), (4.4, 2.5), (5.3, 2.4), (6.2, 2.7)); f, d, s = m.lungo(curva(let), 120); e = np.abs(d) + (m.n2[f] - .5) * 60; k = liscio(10, -10, e - 46); m.H[f] -= k * 11; m.tinta(f, k * .85, hx('#a3946e') * (1 + (m.n3[f] - .5) * .2)[..., None]); m.ink[f] *= 1 - k; m.pietre(k * liscio(.4, .7, m.n2[f]), 620, 2, 8, ['#b3a582', '#8d8064'], f=f); ac = cop(np.abs(d + np.sin(s / 60) * 14) - 7 - (m.n2[f] - .5) * 16, 3); mas = np.zeros((m.h, m.w), F); mas[f] = ac; m.acqua(mas, '#48685f', '#86a08a', -13, onde=.6)
    m.strada(m.u((-.2, 1.6), (.9, 1.55), (1.9, 2.02), (2.9, 2.32), (3.9, 2.12), (4.9, 1.7), (6.2, 1.6)), 58, 'terra', '#b09c70', '#6b5a38')
    for P in (((1.0, .1), (1.02, 1.3)), ((.1, 1.02), (.95, 1.0)), ((.05, 2.55), (.98, 2.62), (1.0, 3.6)), ((2.0, 3.1), (2.02, 4.4)), ((4.98, .2), (5.0, 1.3)), ((5.05, 1.52), (5.95, 1.5)), ((4.98, 2.8), (5.0, 3.9)), ((4.05, 3.2), (4.02, 4.3)), ((1.1, 3.5), (1.9, 3.48))): m.siepe(m.u(*P), 22, '#59602f')
    st = dict(muro='#bfae8a', forte='#8f856a', tetti=[('tegole', '#9a5c36'), ('tegole', '#8d6a42'), ('lamiera', '#7c7460')], pav=[('assi', '#77603f'), ('piastrelle', '#988865')], bassi=['alberi', 'muretti', 'alberi', 'barricata'], chiome='#5f6a34', casse='#8f7347', buco='#3a321f')
    for a, b in (('C2', 'D1'), ('C4', 'D3')):     # un'altura sola su due tessere
        (x, y), (z, w) = m.p(a), m.p(b); f = m.fin((x + z) / 2, (y + w) / 2, 640, 460); mx, my = m.loc(f, x, y), m.loc(f, z, w); d = np.minimum(np.hypot(*mx), np.hypot(*my)); L = np.hypot(z - x, w - y); t = np.clip((mx[0] * (z - x) + mx[1] * (w - y)) / L / L, 0, 1); ds = np.hypot(mx[0] - t * (z - x), mx[1] - t * (w - y)) * 1.12; d = np.minimum(d, ds) / 218 + (m.rum(190, 4, f=f) - .5) * .42; fr = m.rum(26, 3, .6, (.5, 1.7), f=f); g = np.zeros_like(d); c = hx('#a3946f')
        for k in range(3): e = 1. - k * .21 + (fr - .5) * .06; g += liscio(e + .018, e - .018, d); m.tinta(f, np.exp(-((d - e - .02) / .03) ** 2) * .8, c * .6); m.segno(f, np.exp(-((d - e) / .009) ** 2) * .65)
        m.H[f] += g * 23 + (g > .5) * m.rum(60, 4, f=f) * 5; m.tinta(f, (g > .4) * .84, c * (.86 + .11 * g + (m.n3[f] - .5) * .16 + (m.n2[f] - .5) * .24)[..., None]); m.tinta(f, liscio(1.8, 2.6, g) * liscio(.44, .6, m.n2[f]) * .7, '#7d7c49'); m.ink[f] *= 1 - (g > .4) * .4; m.pietre(np.exp(-((d - 1.07) / .08) ** 2), 420, 3, 14, [c * .95, c * .8], f=f); m.antenna(*m.p(b, .26, -.24), 1.2, 120, '#5b564c', 4); m.rocce(*m.p(a, -.28, .22), 46, '#a99a76', 24); m.sacchi([m.p(a, .1 + i, .3 + j) for i, j in ((0, 0), (.1, .02), (.2, -.03))], 2); m.sacchi([m.p(b, -.34 + i, .27 + j) for i, j in ((0, 0), (.1, .03), (.2, .02))], 2)
    m.riempi(st); m.fine = dict(calda=(1.12, 1.02, .82), cielo=(.86, .96, 1.06), satura=1.04)
# ---------------------------------------------------------------- 14. Duel on the ridge: vetro vulcanico
def s14(m):
    m.terra('#26262b', '#3a3a41', '#55555d', 11); A, B, k, ox, oy = _celle(m.X / 74 + (m.n2 - .5), m.Y / 74 + (m.n3 - .5) * .3, 141, .95); g = (B - A) * 37; w = liscio(.4, .62, m.rum(230, 4)); pa, pb = tiri((k * 9999).astype(F), np.zeros_like(k), 3) - .5, tiri((k * 9999).astype(F), np.ones_like(k), 4) - .5; m.H += w * ((ox * pa + oy * pb) * 46 + k * 7) + (1 - w) * m.n3 * 4; m.tinta(m.TUTTO, w * .8, hx('#3b4250') * (.7 + .8 * k)[..., None]); m.luc = np.maximum(m.luc, w * .95); m.segno(m.TUTTO, np.clip(1.6 - g, 0, 1) * w * .5); m.dune(30, .7, 2, (1 - w))
    lav = np.zeros((m.h, m.w), F); cal = np.zeros_like(lav)
    for P in (m.u((1.0, -.2), (1.3, .9), (1.62, 2.0), (1.42, 3.0), (1.8, 4.7)), m.u((5.0, -.2), (4.62, .8), (4.4, 1.6), (4.6, 2.5), (4.2, 3.4), (4.5, 4.7)), m.u((1.62, 2.0), (2.1, 2.42), (2.6, 2.42), (3.1, 2.2), (3.5, 2.05)), m.u((4.4, 1.6), (4.02, 1.96), (3.5, 2.05))):
        f, d, s = m.lungo(curva(P), 90); e = np.abs(d + np.sin(s / 41) * 12) + (m.n2[f] - .5) * 44 + (m.n3[f] - .5) * 10; lav[f] = np.maximum(lav[f], cop(e - 13, 3)); cal[f] = np.maximum(cal[f], np.exp(-(np.clip(e - 13, 0, None) / 16) ** 2))
    m.H -= cal * 9; m.tinta(m.TUTTO, cal * .7, '#1b1614'); cr = liscio(.5, .6, m.rum(26, 3)); m.H = m.H * (1 - lav) + lav * (-12 + cr * 3); m.tinta(m.TUTTO, lav, '#3a1c12'); m.luc *= 1 - lav; m.emi += (lav * (1 - cr * .82) * .74)[..., None] * np.array([1., .36, .07], F); m.emi += (cal * (1 - lav) * .05)[..., None] * np.array([1., .3, .05], F)
    st = dict(muro='#6d6a6c', forte='#5f5c60', tetti=[('piano', '#5c5a5e'), ('tegole', '#4d3f40')], pav=[('cemento', '#4a484c'), ('piastrelle', '#57555a')], bassi=['scogli', 'scogli', 'tronchi', 'colonne'], roccia='#4d5666', casse='#5f5140', buco='#17151a')
    for n in ('C2', 'D1', 'D3', 'C4'):
        x, y = m.p(n); m.altura(x, y, 212, '#4b5262', 3, 26, '#6b7488'); r = m.r; f = m.fin(x, y, 230); u, v = m.loc(f, x, y); t = cop(np.hypot(u, v) - 200, 30); ff = (ox[f] * pa[f] + oy[f] * pb[f]); m.H[f] += t * ff * 40; m.luc[f] = np.maximum(m.luc[f], t); m.C[f] *= (1 + (k[f] - .5) * .5 * t)[..., None]
        for _ in range(9): a = r.uniform(0, 2 * PI); q = r.uniform(.24, .42); m.rocce(x + math.cos(a) * q * T, y + math.sin(a) * q * T, r.uniform(20, 42), '#586277', r.uniform(30, 58), None, 1.6, a); f = m.fin(x + math.cos(a) * q * T, y + math.sin(a) * q * T, 36); m.luc[f] = np.maximum(m.luc[f], .8 * (m.H[f] > 30))
    m.riempi(st); [m.lume(*(m.r.uniform(0, 1, 2) * [m.w, m.h]), (1., .5, .15), m.r.uniform(1, 2.2), .8) for _ in range(150)]
    m.velo = np.maximum(m.velo, liscio(.58, .86, m.rum(280, 4)) * .24); m.velo_c = hx('#5a5352'); m.fine = dict(calda=(1.04, 1.0, .98), cielo=(.92, .95, 1.1), sole=.74, amb=.56, satura=.8)
# ---------------------------------------------------------------- 15. The high ground: un crinale che taglia il fronte
def s15(m):
    m.terra('#4a4429', '#6b633d', '#8d8357', 13); er = m.rum(10, 2, .6); m.H += er * 1.6; m.C *= (1 + (er - .5) * .2)[..., None]; fan = liscio(.5, .66, m.rum(270, 4)); m.tinta(m.TUTTO, fan * .7, hx('#6a563a') * (1 + (m.n3 - .5) * .2)[..., None]); m.ghiaia(['#8c8160', '#665b40'], .8)
    m.strada(m.u((-.2, 1.6), (.8, 1.9), (1.6, 2.4), (2.5, 2.9), (3.6, 3.2), (4.8, 3.4), (6.0, 2.9), (7.2, 2.6)), 66, 'terra', '#93815a', '#4d3f28'); m.strada(m.u((3.4, -.2), (3.9, .6), (4.8, 1.3), (5.6, 1.6), (7.2, 1.4)), 60, 'terra', '#93815a', '#4d3f28')
    for n in m.lista(0): m.buche(n, '#565b48', 4, '#2e2716')
    for n in m.lista(1): m.buche(n, '#565b48', 2, '#2e2716')
    P = [m.p(n) for n in ('C1', 'D2', 'E3')]; f = m.TUTTO; d, s = None, None; fl, dl, sl = m.lungo(curva([(P[0][0] - 60, P[0][1] - 40)] + P + [(P[2][0] + 60, P[2][1] + 40)]), 330); d = np.minimum(np.abs(dl) * 1.0, 999) / 205 + (m.rum(190, 4, f=fl) - .5) * .42; fr = m.rum(26, 3, .6, (.5, 1.7), f=fl); g = np.zeros_like(d); c = hx('#978a63')
    for k in range(3): e = 1. - k * .21 + (fr - .5) * .06; g += liscio(e + .018, e - .018, d); m.tinta(fl, np.exp(-((d - e - .02) / .03) ** 2) * .8, c * .6); m.segno(fl, np.exp(-((d - e) / .009) ** 2) * .65)
    m.H[fl] += g * 23 + (g > .5) * m.rum(60, 4, f=fl) * 5; m.tinta(fl, (g > .4) * .84, c * (.88 + .11 * g + (m.n3[fl] - .5) * .16 + (m.n2[fl] - .5) * .24)[..., None]); m.tinta(fl, liscio(1.8, 2.6, g) * liscio(.46, .62, m.n2[fl]) * .6, '#7b7848'); m.pietre(np.exp(-((d - 1.07) / .08) ** 2), 620, 3, 14, [c * .95, c * .8], f=fl)
    m.trincea([(x + (16 if i % 2 else -16), y + (-14 if i % 2 else 14)) for i, (x, y) in enumerate(m.u((2.62, 1.62), (2.84, 1.72), (3.04, 1.8), (3.24, 1.92)))], 32, 16); m.trincea([(x + (16 if i % 2 else -16), y + (-14 if i % 2 else 14)) for i, (x, y) in enumerate(m.u((3.7, 2.12), (3.9, 2.2), (4.1, 2.32), (4.3, 2.4)))], 32, 16)
    for n in ('C1', 'D2', 'E3'): x, y = m.p(n, .0, -.1); m.edificio(x, y, 120, 96, .1, muro='#97917a', sp=16, alt=24, rovina=.2, tetto='piano', ctetto='#88826c', rtetto=.14, stanze=0, finestre=False); m.sacchi([(x - 92, y + 40), (x - 60, y + 82), (x + 4, y + 92), (x + 66, y + 74)], 2); m.antenna(x + 96, y - 40, .7, 80)
    st = dict(muro='#a59a7c', forte='#847b62', tetti=[('tegole', '#7d4e35'), ('lamiera', '#736d58')], pav=[('assi', '#6b563b'), ('piastrelle', '#847a5f')], bassi=['tronchi', 'barricata', 'scogli', 'carcassa', 'tronchi'], roccia='#8f8466', mezzi='#66654a', casse='#816741', buco='#2e2716')
    m.riempi(st, tuple(m.lista(0))); m.filo(m.u((1.9, .9), (2.5, .92), (3.1, 1.1), (3.6, 1.34))); m.filo(m.u((3.2, 2.9), (3.8, 3.1), (4.4, 3.36), (5.0, 3.5))); polvere(m, .16, '#c1b592'); m.fine = dict(calda=(1.1, 1.01, .84), cielo=(.88, .97, 1.04))

# ---------------------------------------------------------------- la copertina della casa: una strada verso una fortezza, fra le rovine
def copertina():
    m = Mappa.__new__(Mappa); Quadro.__init__(m, 2240, 780, 977); m.n, m.tt, m.cx, m.fine = 0, {}, {}, {}; r = m.r; X = m.X; pp = lambda x, y: (x, y)
    m.terra('#5b4c3a', '#83715a', '#a89777'); m.lastre(27, .03, '#a29374', sterro=.5, var=.2, fuga=.5); m.ghiaia(['#9c8c70', '#6f6049'], .7); m.strada([(-60, 640), (420, 560), (860, 600), (1240, 470), (1600, 420), (1980, 520), (2300, 470)], 132, 'lastre', '#b9a985', passo=22); m.strada([(1240, 860), (1200, 700), (1260, 500)], 64, 'terra', '#a38f6b', '#6d5a40')
    st = dict(muro='#c2b08a', forte='#a89873', tetti=[('tegole', '#96502f')], pav=[('assi', '#7b6144')])
    x, y, w, l = 1720, 176, 380, 300; m.edificio(x, y, w, l, .02, muro=st['muro'], sp=22, alt=54, rovina=.24, pav='cemento', cpav='#7b6b54', stanze=3, tetto='piano', ctetto=st['forte'], rtetto=.3, contraff=True); m.torri(x, y, w, l, .02, 30, '#cdbb93', 74, '#7d8f78'); m.disco(x, y, 98, 8, '#c9b78f'); f, d, a = m.disco(x, y, 88, 6, '#5f8a78', 0, 58); m.segno(f, (np.abs(((a / (2 * PI) * 12) % 1) - .5) < .02 + 1.2 / (d + 6)) * (d < 88) * .55); m.luc[f] = np.maximum(m.luc[f], cop(d - 88) * .5); m.disco(x, y, 15, 10, '#c79a3a', 0, 12)
    for x, y, w, l, a, ro, rt, ct in ((1060, 190, 330, 250, .05, .38, .43, '#96502f'), (2110, 210, 210, 260, -.04, .42, .48, '#8a5236'), (1980, 700, 280, 210, .03, .42, .5, '#96502f'), (600, 170, 300, 230, -.06, .46, .56, '#7f5a3c'), (170, 200, 260, 280, .04, .47, .58, '#8a5236'), (930, 760, 230, 170, .02, .45, .5, '#8a5236')): m.edificio(x, y, w, l, a, muro=st['muro'], sp=15, alt=38, rovina=ro, rtetto=rt, pav='assi', cpav='#7b6144', stanze=2, tetto='tegole', ctetto=ct)
    [m.cratere(x, y, R, '#352b20', ac) for x, y, R, ac in ((760, 420, 66, None), (1390, 640, 58, '#4c5a58'), (360, 420, 48, None), (1500, 250, 44, None), (120, 520, 40, None), (2060, 400, 46, None), (560, 700, 56, '#4c5a58'))]; m.carro(1420, 300, 2.5, 1.35, '#6a6650'); m.carro(330, 690, -.3, 1.3, '#6a6650'); m.sacchi([(1130, 640), (1060, 690), (1050, 750)], 2); m.sacchi([(1500, 560), (1580, 590), (1660, 570)], 2); m.filo([(620, 480), (740, 510), (900, 500)]); [m.cassa(1120 + i * 22, 710 + j * 22, 19, .1) for i in range(3) for j in range(2)]
    m.statua(1400, 100, 1.2, '#cbbb98', .5); m.colonna_caduta(1290, 330, .8, 150, 11, '#cdbb93'); [m.colonna(x, y, 12, r.uniform(28, 56), '#cdbb93') for x, y in ((1250, 390), (1330, 400), (1480, 420))]; m.tenda(860, 300, 130, 38, .5, '#7e3427'); m.tenda(1880, 400, 110, 34, -.4, '#a8772f'); m.pietre(liscio(.55, .8, m.n2), 500, 2, 11, ['#b3a283', '#8d7d63'])
    for x, y, n in ((1420, 300, 9), (330, 690, 7)): [m.lume(x + r.normal(0, 16), y + r.normal(0, 14), (1., .45, .12), r.uniform(4, 10), .9) for _ in range(n)]
    for x, y in ((1420, 300), (330, 690)): u, v = m.X - x, m.Y - y; t = u * .9 - v * .44; q = u * .44 + v * .9; m.velo = np.maximum(m.velo, np.clip(liscio(.38, .8, m.rum(150, 4)) * np.exp(-(q / (34 + np.clip(t, 0, None) * .3)) ** 2) * liscio(-20, 50, t) * np.exp(-np.clip(t, 0, None) / 420) * .75, 0, .6))
    m.velo_c = hx('#423a33'); im = m.dipinto(calda=(1.12, 1.0, .82), cielo=(.86, .93, 1.1)); cv2.imwrite(f'{QUI}/web/tessere/copertina.webp', (cv2.resize(im, (1720, 599), interpolation=cv2.INTER_AREA)[..., ::-1] * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 80]); print('copertina', os.path.getsize(f'{QUI}/web/tessere/copertina.webp') // 1024, 'KB')

# ---------------------------------------------------------------- taglio: due figure per scenario, le tessere in fila (web/tessere/N.webp, 6 per riga, nell'ordine del catalogo) e la mappa intera in piccolo (N-mini.webp)
def bordo(im, seme):                              # il cartone della tessera: spigolo chiaro in alto a sinistra, scuro in basso a destra, bordo consumato
    r = np.random.default_rng(seme); y, x = np.mgrid[0:FIN, 0:FIN].astype(F); gr = cv2.resize(r.random((40, 40)).astype(F), (FIN, FIN), interpolation=cv2.INTER_CUBIC); fi = cv2.resize(r.random((150, 150)).astype(F), (FIN, FIN), interpolation=cv2.INTER_CUBIC); a, b, c, d = x, y, FIN - 1 - x, FIN - 1 - y; e = np.minimum(np.minimum(a, b), np.minimum(c, d)); im = im * (.8 + .2 * liscio(0, 30, e + (gr - .5) * 10))[..., None]; lum = np.clip(1.9 - np.minimum(a, b) * .9, 0, 1) * .34; sc = np.clip(2.6 - np.minimum(c, d), 0, 1) * .5; im = im * (1 - sc[..., None]) + lum[..., None] * hx('#fff2d2') * (1 - im) * .8; gra = np.clip(1 - e / 5, 0, 1) * liscio(.56, .8, gr * .5 + fi * .5); return im * (1 - gra[..., None] * .7) + hx('#d9ccb0') * gra[..., None] * .7
def taglia(m, im, n, ordine):
    righe = -(-len(ordine) // COLONNE); foglio = np.zeros((righe * FIN, COLONNE * FIN, 3), np.uint8); G, g = 88, 3; W, H = max(t['c'] for t in ordine) + 1, max(t['y'] for t in ordine) / 2 + 1; o = np.zeros((int(H * G), W * G, 4), np.uint8)
    for i, t in enumerate(ordine):
        x0, y0 = t['c'] * T, int(t['y'] / 2 * T); a = cv2.resize(im[y0:y0 + T, x0:x0 + T], (FIN, FIN), interpolation=cv2.INTER_AREA); b = (np.clip(bordo(a, n * 100 + i), 0, 1)[..., ::-1] * 255).astype(np.uint8); y, x = i // COLONNE * FIN, i % COLONNE * FIN; foglio[y:y + FIN, x:x + FIN] = b; y, x = int(t['y'] / 2 * G), t['c'] * G; o[y:y + G - g, x:x + G - g, :3] = cv2.resize(b, (G - g, G - g), interpolation=cv2.INTER_AREA); o[y:y + G - g, x:x + G - g, 3] = 255
    cv2.imwrite(f'{QUI}/web/tessere/{n}.webp', foglio, [cv2.IMWRITE_WEBP_QUALITY, 80]); cv2.imwrite(f'{QUI}/web/tessere/{n}-mini.webp', o, [cv2.IMWRITE_WEBP_QUALITY, 74]); return sum(os.path.getsize(f'{QUI}/web/tessere/{n}{k}.webp') for k in ('', '-mini'))
if __name__ == '__main__':
    A = sys.argv[1:]; dove = A[A.index('--intera') + 1] if '--intera' in A else None; num = [a for a in A if a.isdigit()]; cat = {int(s['nome'].split()[0]): s['t'] for s in json.load(open(QUI + '/web/dati/catalogo.json', encoding='utf8'))['scenari']}
    if 'copertina' in A or not num: copertina()
    if A == ['copertina']: sys.exit()
    for n in sorted(cat):
        if num and str(n) not in num: continue
        t0 = time.time(); m = Mappa(n, cat[n]); globals()[f's{n}'](m); im = m.dipinto(**m.fine)
        if dove: k = .5; cv2.imwrite(f'{dove}/{n}.png', (cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)[..., ::-1] * 255).astype(np.uint8)); print(n, im.shape, f'{time.time() - t0:.0f} s', flush=True)
        else: b = taglia(m, im, n, cat[n]); print(n, len(cat[n]), 'tessere', b // 1024, 'KB', f'{time.time() - t0:.0f} s', flush=True)
