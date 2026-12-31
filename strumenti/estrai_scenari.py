#!/usr/bin/env python3
# Legge lo scenario book (la pagina di Matteo) e ne ricava web/dati/scenari.json: mappe, obiettivi, partenze, regole speciali.
# Uso: python3 -I estrai_scenari.py scenario_book.html web/dati/scenari.json
import sys, re, json
from html.parser import HTMLParser

class Nodo:
    def __init__(s, tag, at, padre): s.tag, s.at, s.padre, s.figli = tag, dict(at), padre, []
    def cls(s): return (s.at.get('class') or '').split()
    def testo(s): return ''.join(f if isinstance(f, str) else f.testo() for f in s.figli)
    def tutti(s, tag=None, c=None):
        for f in s.figli:
            if isinstance(f, str): continue
            if (tag is None or f.tag == tag) and (c is None or c in f.cls()): yield f
            yield from f.tutti(tag, c)
    def uno(s, tag=None, c=None): return next(s.tutti(tag, c), None)
VUOTI = {'br', 'img', 'meta', 'link', 'hr', 'input', 'use', 'path', 'image', 'stop'}
class Albero(HTMLParser):
    def __init__(s): super().__init__(convert_charrefs=True); s.rad = Nodo('rad', [], None); s.q = s.rad
    def handle_starttag(s, t, a):
        n = Nodo(t, a, s.q); s.q.figli.append(n)
        if t not in VUOTI: s.q = n
    def handle_startendtag(s, t, a): s.q.figli.append(Nodo(t, a, s.q))
    def handle_endtag(s, t):
        n = s.q
        while n and n.tag != t: n = n.padre
        if n and n.padre: s.q = n.padre
    def handle_data(s, d): s.q.figli.append(d)

def html(n):   # testo con il solo grassetto e le stelle, il resto senza vestiti
    o = ''
    for f in n.figli:
        if isinstance(f, str): o += f.replace('&', '&amp;').replace('<', '&lt;'); continue
        if f.tag == 'svg' and 'star' in f.cls(): o += '<i class="stella%s"></i>' % (' grande' if 'big' in f.cls() else '')
        elif f.tag in ('b', 'strong', 'em'): o += '<b>' + html(f) + '</b>'
        elif f.tag == 'br': o += '<br>'
        elif f.tag == 'svg' or f.tag == 'style': pass
        else: o += html(f)
    return o

def main(src, dst):
    a = Albero(); a.feed(open(src, encoding='utf8').read()); out = []
    for i in range(1, 16):
        s = next(n for n in a.rad.tutti('section') if n.at.get('id') == f's{i}')
        d = {'n': i, 'nome': re.sub(r'^\s*\d+\s*', '', s.uno('h2').testo()).strip()}
        tag = [x.testo().strip() for x in s.uno('p', 'tags').tutti('span')]
        d['tipo'] = tag[0]; d['luogo'] = s.uno('span', 'place').testo().strip(); d['etichette'] = [t for t in tag[1:] if t != d['luogo']]
        d['durata'] = next((t for t in tag if t.endswith('game')), '')
        d['storia'] = s.uno('p', 'tale').testo().strip(); d['obiettivi'] = []
        for g in ('g1', 'g2'):
            x = s.uno('div', g); h = x.uno('h3'); ini = h.uno('span', 'ini') is not None
            t = h.testo().replace('Initiative', '').strip(); d['obiettivi'].append({'chi': t, 'iniziativa': ini, 'testo': ' '.join(html(p) for p in x.tutti('p'))})
        ts = []; m = s.uno('div', 'map')
        for t in m.tutti('div', 't'):
            r = re.match(r'grid-area:(\d+)/(\d+)', t.at['style']); c = t.cls(); q = {'nome': t.uno('b').testo().strip(), 'riga': int(r[1]), 'col': int(r[2]), 'classi': [k for k in c if k not in ('t',)]}
            cv = t.uno('span', 'cv'); q['cop'] = int(cv.uno('i').testo()) if cv and cv.uno('i') else None
            q['ob'] = [{'v': o.testo().strip(), 'cl': [k for k in o.cls() if k != 'ob'], 'aria': o.at.get('aria-label')} for o in t.tutti('span') if any(k.startswith('ob') for k in o.cls())]
            q['altri'] = [{'tag': o.tag, 'cl': o.cls(), 'aria': o.at.get('aria-label'), 'v': o.testo().strip()} for o in t.tutti() if o.tag in ('i', 'svg', 'span', 'em') and o.at.get('aria-label') and 'cn' not in o.cls() and 'em' not in o.cls()]
            q['ingressi'] = [{'lato': 1 if 'e1' in e.cls() else 2, 'v': e.testo().strip() or 'ALL'} for e in t.tutti('i', 'em')]
            q['pedine'] = [{'lato': 1 if 'e1' in e.cls() else 2, 'v': e.testo().strip() or 'H', 'tipo': next((k for k in e.cls() if k.startswith('k')), '')} for e in t.tutti('i', 'cn')]
            ts.append(q)
        d['tessere'] = ts; d['partenze'] = []
        st = s.uno('dl', 'strip')
        for dv in [x for x in st.figli if not isinstance(x, str) and x.tag == 'div']:
            d['partenze'].append({'mazzo': dv.uno('div', 'dk').testo().strip(), 'pedine': [[r.uno('b').testo().strip(), [c.testo().strip() or 'H' for c in r.tutti('span', 'cn')]] for r in dv.tutti('div', 'row')], 'ingresso': html(dv.uno('div', 'ent')) if dv.uno('div', 'ent') else ''})
        ru = s.uno('div', 'rules'); d['speciali'] = []
        if ru:
            for dv in ru.uno('dl').tutti('div'):
                if dv.uno('dt'): d['speciali'].append([dv.uno('dt').testo().strip(), html(dv.uno('dd')).strip()])
        fr = s.uno('p', 'from'); d['origine'] = fr.uno('i').testo().strip() if fr and fr.uno('i') else ''
        out.append(d)
    json.dump(out, open(dst, 'w', encoding='utf8'), ensure_ascii=False, indent=1); return out
if __name__ == '__main__':
    o = main(sys.argv[1], sys.argv[2]); print(len(o), 'scenari,', sum(len(s['tessere']) for s in o), 'tessere')
