// Il motore del gioco online: le regole e il bot del simulatore, un passo alla volta. Si compila in WebAssembly (compila.sh) e lo stesso file gira nel programma e nel browser.
// Una partita e' un blocco di byte (Stato): chi chiama lo copia dentro con mem(), da' un comando e lo ricopia fuori. Un comando che ha bisogno di una scelta o di un lancio di dadi si ferma e chiede;
// chi chiama lo rida' dall'inizio con le risposte raccolte fin li'. Finche' non e' completo lo Stato non cambia.
// Unofficial pitch prototype. Warhammer 40,000 and all faction and unit names are trademarks of Games Workshop Ltd. Undaunted is a trademark of Osprey Games. No affiliation or endorsement is implied.
#include "mappe_e_mazzi.hpp"
#include "mazzi_testo.hpp"      // fatto da compila.sh con mazzi_approvati.txt
#ifdef __wasm__
#define FUORI(n) extern "C" __attribute__((export_name(#n)))
#else
#define FUORI(n) extern "C"
#endif

enum { PREPARA, OFFERTA, TURNO, FINITA };
struct Stato { Game g; Rng r; Rng rb[2]; int8_t fase = PREPARA, ord = 0, att = -1, um[2] = {0, 0}, off[2] = {-2, -2}; uint32_t passo = 0; Game pr[2]; int8_t prs[2] = {0, 0}; };      // pr: la posizione su cui ogni bot ha stimato le carte l'ultima volta (Player::prep)
static Stato P, Q; static int32_t IN[1024]; static string OUT; static bool PRONTO = false, TAB[NFAC] = {}; static int NASCONDI = 1;

// ---- testo che esce
static void num(long v) { char b[24]; snprintf(b, 24, "%ld", v); OUT += b; }
static void chiave(const char* k) { if (OUT.back() != '{' && OUT.back() != '[') OUT += ','; OUT += '"'; OUT += k; OUT += "\":"; }
static void kv(const char* k, long v) { chiave(k); num(v); }
static void testo(const string& t) { OUT += '"'; for (char c : t) { if (c == '"' || c == '\\') OUT += '\\'; OUT += c; } OUT += '"'; }
static void kt(const char* k, const string& t) { chiave(k); testo(t); }
template <class T> static void lista(const char* k, const T* v, int n) { chiave(k); OUT += '['; for (int z = 0; z < n; z++) { if (z) OUT += ','; num(v[z]); } OUT += ']'; }

static void statoJson(const Stato& q) { const Game& g = q.g; OUT += '{'; kv("sc", g.sc); kv("round", g.round); kv("init", g.init); kv("fase", q.fase); kv("ord", q.ord); kv("att", q.att); kv("vince", g.winner); kv("motivo", g.reason); kv("faro", g.bval); { const int o[2] = {q.off[0] != -2, q.off[1] != -2}; lista("offerto", o, 2); }
  chiave("mine"); OUT += '['; bool pr = true; for (int i = 0; i < 2; i++) for (int a = 0; a < g.N(); a++) for (int b = a + 1; b < g.N(); b++) { const int e = SC[g.sc].ed[a][b]; if (e >= 0 && ((g.mines[i] >> e) & 1)) { if (!pr) OUT += ','; pr = false; OUT += '['; num(a); OUT += ','; num(b); OUT += ','; num(i); OUT += ']'; } } OUT += ']';
  chiave("lati"); OUT += '['; for (int i = 0; i < 2; i++) { const Side& a = g.s[i]; const int nk = g.nk(i), nu = g.nu(i); if (i) OUT += ','; OUT += '{'; kv("f", a.f); kv("dado", a.die); kv("usato", a.upused); kv("blocco", a.noup); kv("offerta", a.bid); kv("oath", a.oath); kv("oathb", a.oathb); kv("tracc", a.res); kv("max", g.cap(i)); kv("piu1", a.plus1); kv("coperto", a.bg); kv("fumo", a.smoke); kv("portali", a.portals); kv("passato", a.gate); kv("score", a.score); kv("punti", g.op(i)); kv("asc", a.asc); kv("stadio", a.stage); kv("patto", a.pact); kv("surge", a.surge); kv("minea", a.mines); kv("mineb", a.mines2); kv("cima", a.top);
    chiave("sospesi"); OUT += '['; for (int z = 0; z < a.np; z++) { if (z) OUT += ','; OUT += '['; num(a.p[z].type); OUT += ','; num(a.p[z].card); OUT += ','; num(a.p[z].x); OUT += ']'; } OUT += ']'; { const int o[3] = {a.ordt, a.ordq, a.ordv}; lista("ordine", o, 3); }
    lista("mk", a.mk, g.N()); chiave("u"); OUT += '['; for (int u = 0; u < nu; u++) { if (u) OUT += ','; const Unit& x = a.u[u]; if (x.t < 0 && !x.smoke) { OUT += '0'; continue; } const int v[13] = {x.t, x.sup, x.rout, x.armor, x.juice, x.pb, x.poison, x.watch, x.smoke, x.marks, x.ml, x.hit, x.trench}; OUT += '['; for (int z = 0; z < 13; z++) { if (z) OUT += ','; num(v[z]); } OUT += ']'; } OUT += ']';
    lista("mazzo", a.deck, nk); lista("scarti", a.disc, nk); lista("mano", a.hand, nk); lista("giocate", a.play, nk); lista("riserva", a.supply, nk); lista("fuori", a.gone, nk);
    if (g.fa(i).two) { const int v[2] = {g.deckTotal(i, a.deck, 0), g.deckTotal(i, a.deck, 1)}; lista("mazzi", v, 2); }
    // condizioni che la tessera mostra: Synapse, Vox, Stealth, Insieme
    { int v[UN]; for (int u = 0; u < nu; u++) v[u] = !g.on(i, u) ? 0 : (g.inSyn(i, u) ? 1 : 0) | (g.inVox(i, u) ? 2 : 0) | (g.stealthy(i, u) ? 4 : 0) | (g.together(i, u) >= 2 ? 8 : 0) | (g.nosup(i, u) ? 16 : 0) | (g.tdie(i, u) ? 32 : 0); lista("cond", v, nu); }
    OUT += '}'; } OUT += "]}"; }

static const char* EN[] = {"passo", "entra", "lascia", "mina", "minavia", "overwatch", "bersaglio", "persa", "assorbe", "rotta", "caduta", "ritorno", "eliminata", "eroe", "soppressa", "spostata", "esplora", "fog", "controllo", "chiuso", "pesca", "mescola", "recluta", "rialza", "ascesa", "evacua", "strike", "punti", "morale", "indietro", "pedina", "juice", "overload", "fuorirotta", "attacco", "tolta"};
static const char* DN[] = {"dadi", "carta", "guardia", "sposta", "gruppo", "ascesa", "evacua", "strike", "variante", "ingresso"};

struct Tav : Tavolo {
  bool fermo = false, primo = true; int n = 0, i = 0, da = 0, errore = 0; string dom, st; const char* cosa = "attacco"; int c[6] = {0}; struct B { int j, u, tn, dadi, z, n, g; bool fatto; } b[24]; int nb = 0; int at[5] = {-1, -1, -1, -1, -1};
  void inizia(int primo_, int quante) { fermo = false; primo = true; da = primo_; n = quante; i = 0; errore = 0; dom.clear(); st.clear(); nb = 0; cosa = "attacco"; for (int& z : c) z = 0; for (int& z : at) z = -1; ml = false; OUT = "{\"ev\":["; }
  void riga(const char* nome) { if (!primo) OUT += ','; primo = false; OUT += "[\""; OUT += nome; OUT += '"'; }
  void dico(const char* nome, std::initializer_list<int> v) { if (fermo) return; riga(nome); for (int x : v) { OUT += ','; num(x); } OUT += ']'; }
  bool umano(int k) const override { return Q.um[k]; }
  void ev(const Game&, int t, int a, int b_, int c_, int d, int e) override { if (fermo) return;
    if (t == E_MINA) cosa = "mina", c[0] = a, c[1] = b_, c[2] = c_, c[3] = d; if (t == E_OVERWATCH) cosa = "overwatch", c[0] = a, c[1] = b_, c[2] = c_, c[3] = d;
    if (t == E_ATTACCO) { nb = 0; at[0] = a; at[1] = b_; at[2] = c_; at[3] = d; at[4] = e; } if (t == E_BERSAGLIO && nb < 24) b[nb++] = {a, b_, c_, d, e & 255, (e >> 8) & 255, e >> 16, false};
    dico(EN[t], {a, b_, c_, d, e}); }
  // risposta gia' data, o domanda
  int guarda() const override { return !fermo && i < n ? IN[da + i] : -1; }      // la prossima risposta, senza prenderla
  int scegli(const Game& g, int tipo, int chi, const int* op, int m, int df, int a, int b_) override { if (fermo || !Q.um[chi]) return df;
    if (i < n) { const int v = IN[da + i++]; for (int z = 0; z < m; z++) if (op[z] == v || (tipo == D_GRUPPO && v >= 0 && op[z] >= 0 && (op[z] & Game::GRUPPO_V) == (v & Game::GRUPPO_V))) { dico("scelta", {tipo, chi, op[z]}); return op[z]; } errore = 1; fermo = true; return df; }
    fermo = true; string tieni; tieni.swap(OUT); OUT = "{"; kt("tipo", DN[tipo]); kv("chi", chi); lista("op", op, m); kv("df", df); kv("a", a); kv("b", b_); OUT += '}'; dom = OUT; OUT.clear(); statoJson(Q); st = OUT; OUT.swap(tieni); (void)g; return df; }
  // da che cosa e' fatto il numero da raggiungere: Difesa, Trincea, Copertura, Fumo, Distanza, Insieme, Veleno, Oath, altri bonus
  void parti(const Game& g, int j, int u, int tn, int* v) const { for (int z = 0; z < 9; z++) v[z] = 0; if (j < 0) { if (cosa[0] == 'm') v[0] = g.ui(c[0], c[1]).df; else { const int y = cosa[0] == 'o' ? 1 - c[0] : 0, w = cosa[0] == 'o' ? c[2] : c[1]; mis(g, 1 - y, y, w, cosa[0] == 'o' ? g.dist(g.s[c[0]].u[c[1]].t, c[3]) : 0, false, cosa[0] == 'o' ? g.s[c[0]].u[c[1]].t : -1, v); } }
    else if (u >= GATE) { v[0] = 7; if (at[3] == PIERCE && at[4] >= 0 && at[2] >= 0) v[4] = g.dist(at[2], at[4]); }
    else { const int k = at[3]; int d = k == BOMB || k == JUMP || k == CUT || at[2] < 0 ? 0 : g.dist(at[2], g.s[j].u[u].t); if (Q.g.s[at[0]].f == TAU && (k == ATTACK || k == PUSHA || k == SUPPRESS) && ml) d = 0; mis(g, at[0], j, u, d, ignores(k), k == JUMP || k == CUT ? -1 : at[2], v); v[5] = 0; const int s = v[0] + v[1] + v[2] + v[3] + v[4] + v[6] + v[7]; if (g.fa(j).u[u].slots > 1 && tn > s) v[5] = 1; }
    v[8] = tn - (v[0] + v[1] + v[2] + v[3] + v[4] + v[5] + v[6] + v[7]); }
  bool ml = false;
  static void mis(const Game& g, int i, int j, int u, int d, bool ign, int from, int* v) { const Unit& x = g.s[j].u[u]; v[0] = g.ui(j, u).df; if (x.armor) v[0] = std::max(v[0], x.armor == 2 ? 6 : 7); v[1] = x.trench; v[4] = d; if (!ign) { if (!g.ui(j, u).nocover && !g.overHills(from, x.t)) v[2] = g.cover(x.t); if (((g.s[0].smoke | g.s[1].smoke) >> x.t) & 1) v[3] = 2; } if (i != j) { v[6] = -x.poison; if (g.s[i].oath == u) v[7] = -g.s[i].oathb; } }
  void tiro(const Game& g, int j, int u, int tn, int dadi, int lati) override { if (fermo) return; const int chi = g.me; int z = -1; if (j >= 0) for (int y = 0; y < nb && z < 0; y++) if (!b[y].fatto && b[y].j == j && b[y].u == u) z = y; if (z >= 0) b[z].fatto = true; const char* cs = j >= 0 ? "attacco" : cosa;
    if (!Q.um[chi]) return; if (i < n) { if (IN[da + i++] != 1) errore = 1, fermo = true; return; }
    fermo = true; string tieni; tieni.swap(OUT); OUT = "{"; kt("tipo", "dadi"); kv("chi", chi); kt("cosa", cs); kv("j", j); kv("u", u); kv("tn", tn); kv("dadi", dadi); kv("lati", lati); kv("z", z); kv("n", nb); int v[9]; parti(g, j, u, tn, v); lista("parti", v, 9); if (j < 0) lista("ctx", c, 4); lista("att", at, 5); chiave("resto"); OUT += '['; bool p = true; if (j >= 0) for (int y = z + 1; y < nb; y++) { if (!p) OUT += ','; p = false; OUT += '['; num(b[y].j); OUT += ','; num(b[y].u); OUT += ','; num(b[y].tn); OUT += ','; num(b[y].dadi); OUT += ']'; } OUT += "]}"; dom = OUT; OUT.clear(); statoJson(Q); st = OUT; OUT.swap(tieni); }
  void dadi(const Game& g, int j, int u, int tn, int m, const int8_t* v, bool h) override { if (fermo) return; int p[9]; parti(g, j, u, tn, p); riga("dadi"); OUT += ','; num(g.me); OUT += ",\""; OUT += j >= 0 ? "attacco" : cosa; OUT += '"'; for (int x : {j, u, tn, (int)h}) { OUT += ','; num(x); } OUT += ",["; for (int z = 0; z < m; z++) { if (z) OUT += ','; num(v[z]); } OUT += "],["; for (int z = 0; z < 9; z++) { if (z) OUT += ','; num(p[z]); } OUT += "],["; for (int z = 0; z < 4; z++) { if (z) OUT += ','; num(c[z]); } OUT += "]]"; }
};
static Tav T_;
static int FATI[8], FATI_N = 0, FATI_I = 0;      // prove delle regole: i prossimi Fate Die. Vuoto in ogni partita

static void puntatori(Stato& q) { q.g.rng = &q.r; q.g.log = nullptr; q.g.force = nullptr; }
// ---- il giro della partita, lo stesso di playRound() in bots.hpp
static void finita(Stato& q) { q.fase = FINITA; T_.dico("fine", {q.g.winner, q.g.reason}); }
static void nuovoRound(Stato& q) { Game& g = q.g; g.round++; T_.dico("round", {g.round}); for (int i = 0; i < 2; i++) g.drawHand(i); q.fase = OFFERTA; q.att = -1; for (int i = 0; i < 2; i++) { const int lm = g.fa(i).lm; q.off[i] = lm >= 0 && g.s[i].hand[lm] ? lm : Game::total(g.s[i].hand, g.nk(i)) ? -2 : -1; if (q.off[i] >= 0) T_.dico("obbligo", {i, q.off[i]}); } }
static void iniziaTurno(Stato& q) { Game& g = q.g; const int i = q.ord ? 1 - g.init : g.init; q.att = i; T_.dico("turno", {i}); g.me = i; g.startTurn(i); if (g.winner >= 0) finita(q); else q.fase = TURNO; }
static void rivela(Stato& q) { Game& g = q.g; int v[2]; for (int i = 0; i < 2; i++) v[i] = q.off[i] < 0 ? -1 : g.cd(i, q.off[i]).init; T_.dico("offerte", {q.off[0], q.off[1], v[0], v[1]}); const int nw = v[0] == v[1] ? g.init : v[1] > v[0]; for (int i = 0; i < 2; i++) if (q.off[i] >= 0) { g.s[i].hand[(int)q.off[i]]--; g.s[i].bid = q.off[i]; }
  T_.dico("iniziativa", {nw, nw != g.init, v[0] == v[1]}); if (nw != g.init) for (int i = 0; i < 2; i++) { g.s[i].die = FATI_I < FATI_N ? FATI[FATI_I++] : g.rng->below(3); g.s[i].oath = -1; g.s[i].oathb = 0; T_.dico("fate", {i, g.s[i].die}); } g.init = nw; q.ord = 0; iniziaTurno(q); }
static void fineRound(Stato& q) { Game& g = q.g; T_.dico("fineround", {g.round}); endRound(g); if (g.winner >= 0) finita(q); else if (g.round >= RULES.max_rounds) { g.reason = 5; finita(q); } else nuovoRound(q); }
static void fineTurno(Stato& q) { Game& g = q.g; const int i = q.att; g.me = i; T_.dico("fineturno", {i}); g.endTurn(i); if (g.winner >= 0) finita(q); else if (!q.ord) { q.ord = 1; iniziaTurno(q); } else fineRound(q); }

// ---- opzioni e numeri
static const int CAMPI = 26;
static void metti(const Opt& o, int32_t* v) { const int w[CAMPI] = {o.card, o.ai, o.ru, o.k, o.u, o.place, o.x, o.lo, o.hi, o.sq, o.tu, o.tt, o.ct, o.np, o.path[0], o.path[1], o.path[2], o.k2, o.x2, o.rem, o.cost, o.src, o.mask, o.up | o.tor << 1 | o.pend << 2 | o.port << 3 | o.mv << 4, o.extra, o.ris}; for (int z = 0; z < CAMPI; z++) v[z] = w[z]; }
static Opt leggi(const int32_t* v) { Opt o; o.card = v[0]; o.ai = v[1]; o.ru = v[2]; o.k = v[3]; o.u = v[4]; o.place = v[5]; o.x = v[6]; o.lo = v[7]; o.hi = v[8]; o.sq = v[9]; o.tu = v[10]; o.tt = v[11]; o.ct = v[12]; o.np = v[13]; for (int z = 0; z < 3; z++) o.path[z] = v[14 + z]; o.k2 = v[17]; o.x2 = v[18]; o.rem = v[19]; o.cost = v[20]; o.src = v[21]; o.mask = v[22]; o.up = v[23] & 1; o.tor = v[23] & 2; o.pend = v[23] & 4; o.port = v[23] & 8; o.mv = v[23] & 16; o.extra = v[24]; o.ris = v[25]; return o; }

// La mano nemica e' nascosta: il bot vede quante carte ha il nemico in mano, non quali. Le carte di mano e mazzo si rimescolano con un generatore che dipende solo da cose che tutti vedono
static Game nascosta(const Stato& q, int i) { Game x = q.g; if (!NASCONDI) return x; const int j = 1 - i; Side& e = x.s[j]; e.top = -1; Rng r(0x5DEECE66DULL ^ (uint64_t)(x.round * 7919 + x.sc * 131 + i * 17 + x.s[i].np)); const Faction& f = x.fa(j);
  for (int d = 0; d < (f.two ? 2 : 1); d++) { int h = 0, m = 0; for (int k = 0; k < x.nk(j); k++) if (!f.two || f.c[k].dk == d) { h += e.hand[k]; e.deck[k] += e.hand[k]; e.hand[k] = 0; m += e.deck[k]; } for (; h && m; h--, m--) { int w = r.below(m), k = 0; for (;; k++) if (!f.two || f.c[k].dk == d) { if (w < e.deck[k]) break; w -= e.deck[k]; } e.deck[k]--; e.hand[k]++; } } return x; }
// I livelli di una partita vera: 0 facile e 1 normale (chi gioca da poco: vedi mano), 2 difficile (il bot del simulatore, quello delle prove di bilanciamento), 3 molto difficile (prova le sue mosse su tante mani possibili del nemico). 8 e 9 servono solo a misurare
static int PROVA_AVANTI[4] = {32, 2, 3, 130};
FUORI(prova_avanti) void prova_avanti(int n, int round, int quante, int sicuro) { const int v[4] = {n, round, quante, sicuro}; for (int z = 0; z < 4; z++) PROVA_AVANTI[z] = v[z]; }
static Style stile(int f, int sc, int liv) { Style s; if (f == NEC) s.nplan = 1, s.wplan = 6; tuned(s, f, sc); if (liv == 3) s.ahead = 32, s.rounds = 2, s.cand = 6, s.sure = 1; if (liv == 8) s.ahead = PROVA_AVANTI[0], s.rounds = PROVA_AVANTI[1], s.cand = PROVA_AVANTI[2], s.sure = PROVA_AVANTI[3] / 100.0; return s; }
// il bot di una partita vera non spreca colpi. Nelle prove che lo confrontano con il simulatore NASCONDI e' 0, e gioca come lui
static double PROVA_DUE = 0, PROVA_LOCK = 0, PROVA_OP = 0;
static Style vero(int f, int sc, int liv) { Style s = stile(f, sc, liv == 7 ? 2 : liv); s.nowaste = NASCONDI; Player::due() = NASCONDI && liv == 7 ? PROVA_DUE : 0; if (NASCONDI) s.wlock = liv == 7 ? PROVA_LOCK : 20, s.wop = liv == 7 ? PROVA_OP : 12; return s; }      // 20 e 12 sono misurati: con le reliquie vince il 60% contro chi non le pesa (440 partite), sugli altri obiettivi il 53% (1.360)
static void tabelle(int f) { if (!TAB[f]) { TABF = 1u << f; Player::tables(); TAB[f] = true; } }

static void ricorda(const Player& p, int i) { if (p.ready) { P.pr[i] = p.snap; P.pr[i].rng = nullptr; P.pr[i].log = nullptr; P.pr[i].force = nullptr; P.prs[i] = 1; } }

FUORI(mem) void* mem() { return &P; }
FUORI(mem_n) int mem_n() { return sizeof P; }
FUORI(ingresso) int32_t* ingresso() { return IN; }
FUORI(testo_p) const char* testo_p() { return OUT.c_str(); }
FUORI(testo_n) int testo_n() { return OUT.size(); }
FUORI(nascondi) void nascondi(int v) { NASCONDI = v; }

// carte: 1 come sono scritte sulle carte, 0 come nel simulatore (per confrontare le partite)
FUORI(avvia) int avvia(int carte) { if (PRONTO) return SC.size(); loadData(); loadV2(); for (const char* t : {MAZZI_TESTO, carte ? CORREZIONI_TESTO : ""}) { std::istringstream in(t); string l; while (std::getline(in, l)) modline(l); } for (int f = 0; f < NFAC; f++) if (f == TYR || f == AM || ((MODDED >> f) & 1)) refin(f); SC[1].goal[0] = 1; SC[2].goal[0] = 8; RULES.sc2_mode = 1; RULES.sc2_target = 30; RULES.max_rounds = 150; RULES.libro = carte; PRONTO = true; return SC.size(); }

FUORI(catalogo) int catalogo() { OUT = "{"; auto acts = [](const Act& a) { OUT += '['; for (int v : {(int)a.k, (int)a.x, (int)a.lo, (int)a.hi, (int)a.sq}) { if (OUT.back() != '[') OUT += ','; num(v); } OUT += ']'; };
  chiave("tipi"); OUT += '['; for (int k = 0; k < NKIND; k++) { if (k) OUT += ','; testo(KNAME[k]); } OUT += ']'; chiave("fazioni"); OUT += '['; for (int f = 0; f < NFAC; f++) { if (f) OUT += ','; const Faction& q = F[f]; OUT += '{'; kt("sigla", FNAME[f]); kt("nome", q.name); kv("due", q.two); kv("rotta", q.rout); kv("lm", q.lm); kv("fog", q.fog);
    for (int al = 0; al < (f == CHA ? 2 : 1); al++) { chiave(al ? "nere" : "carte"); OUT += '['; bool p = true; for (auto& c : al ? q.alt : q.c) { if (!p) OUT += ','; p = false; OUT += '{'; kt("nome", c.name); kt("unita", c.unit); kv("cat", c.cat); kv("sq", c.sq); kv("init", c.init); kv("df", c.df); kv("n", c.n); kv("u", c.u); kv("dk", c.dk); chiave("a"); OUT += '['; for (size_t z = 0; z < c.a.size(); z++) { if (z) OUT += ','; acts(c.a[z]); } OUT += ']'; chiave("up"); OUT += '['; for (size_t z = 0; z < c.up.size(); z++) { if (z) OUT += ','; OUT += '['; num(c.up[z].sym); OUT += ','; num(c.up[z].idx); OUT += ','; acts(c.up[z].a); OUT += ','; num(c.up[z].extra); OUT += ']'; } OUT += "]}"; } OUT += ']'; }
    for (int al = 0; al < (f == CHA ? 2 : 1); al++) { chiave(al ? "uniteNere" : "unita"); OUT += '['; bool p = true; for (auto& u : al ? q.altu : q.u) { if (!p) OUT += ','; p = false; OUT += '{'; kt("nome", u.name); kv("cat", u.cat); kv("sq", u.sq); kv("df", u.df); kv("maisop", u.nosupp); kv("maispinta", u.nopush); kv("undying", u.undying); kv("guardie", u.guards ? u.gm : 0); kv("control", u.control); kv("stealth", u.stealth); kv("nocop", u.nocover); kv("vola", u.flying); kv("st", u.st); kv("serve", u.need); kv("grp", u.grp); kv("slot", u.slots); kv("dk", u.dk); kv("syn", u.syn); kv("da", u.give); kv("dasq", u.gsq); kv("vox", u.vox); kv("sgt", u.sgt); kv("comm", u.comm); OUT += '}'; } OUT += ']'; } OUT += '}'; } OUT += ']';
  chiave("scenari"); OUT += '['; for (size_t z = 0; z < V2.size(); z++) { if (z) OUT += ','; const Scen& s = SC[V2[z]]; OUT += '{'; kv("id", V2[z]); kt("nome", s.name); kv("kind", s.kind); kv("target", s.target); lista("goal", s.goal, 2); kv("init", s.startInit); kv("lock", s.lock); { const int w[2] = {s.rwin[0], s.rwin[1]}; lista("rout", w, 2); } lista("force", s.force, 2); kv("faro", s.beacon); kv("pad", s.pad); lista("dep0", s.deploy[0], 2); lista("dep1", s.deploy[1], 2); lista("sct0", s.sct[0], 2); lista("sct1", s.sct[1], 2); chiave("t"); OUT += '['; for (int t = 0; t < s.n; t++) { if (t) OUT += ','; OUT += '{'; kt("n", s.nm[t]); kv("c", s.line[t]); kv("y", s.pos[t]); kv("cop", s.cover[t]); kv("pt", s.pts[t]); kv("h", (s.hills >> t) & 1); kv("x", (s.xx >> t) & 1); kv("s0", (s.sc[0] >> t) & 1); kv("s1", (s.sc[1] >> t) & 1); kv("c0", (s.ct[0] >> t) & 1); kv("c1", (s.ct[1] >> t) & 1); lista("v", s.ad[t], s.na[t]); OUT += '}'; } OUT += "]}"; } OUT += "]}"; return OUT.size(); }

static int chiudi() { TAV = nullptr; OUT += "]"; if (T_.errore) { OUT = "{\"errore\":\"risposta non valida\"}"; return 2; } if (T_.fermo) { OUT += ",\"dom\":" + T_.dom + ",\"st\":" + T_.st + "}"; return 1; } Q.passo++; puntatori(Q); P = Q; OUT += ",\"dom\":null,\"st\":"; statoJson(P); OUT += "}"; return 0; }
// Nuova partita. IN: le risposte (varianti del mazzo iniziale e ingressi, prima quelle del Player 1)
FUORI(nuova) int nuova(int scen, int f0, int f1, uint32_t lo, uint32_t hi, int um0, int um1, int nr) { avvia(1); Q = Stato(); Q.r = Rng((uint64_t)hi << 32 | lo); Q.um[0] = um0; Q.um[1] = um1; T_.inizia(0, nr); TAV = &T_; Q.g.setup(scen, f0, f1, Q.r); puntatori(Q); if (!T_.fermo) { Q.rb[0] = Rng(Q.r.s * 31 + 7); Q.rb[1] = Rng(Q.r.s * 37 + 11); for (int i = 0; i < 2; i++) T_.dico("fate", {i, Q.g.s[i].die}); T_.dico("primo", {Q.g.init}); Q.g.check(); nuovoRound(Q); } return chiudi(); }
// Comandi. 1 offerta (IN: carta), 2 azione (IN: i campi, quante reclute, quali), 3 fine turno. Poi le risposte
FUORI(comando) int comando(int tipo, int chi, int nr) { TRUCCO_I = 0; FATI_I = 0; Q = P; puntatori(Q); T_.inizia(tipo == 2 ? CAMPI + 5 : 1, nr); TAV = &T_; Game& g = Q.g; bool ok = true;
  if (tipo == 1) { const int k = IN[0]; ok = Q.fase == OFFERTA && k >= 0 && k < g.nk(chi) && g.s[chi].hand[k] && Q.off[chi] == -2; if (ok) { Q.off[chi] = k; T_.dico("offerto", {chi}); if (Q.off[0] != -2 && Q.off[1] != -2) rivela(Q); } }
  else if (tipo == 4) { ok = Q.fase == OFFERTA && Q.off[0] != -2 && Q.off[1] != -2; if (ok) rivela(Q); }      // nessuno dei due ha niente da scegliere
  else if (tipo == 2) { ok = Q.fase == TURNO && Q.att == chi; if (ok) { const Opt o = leggi(IN); int8_t pk[4]; const int np = std::max(0, std::min<int>(4, IN[CAMPI])); for (int z = 0; z < np; z++) pk[z] = IN[CAMPI + 1 + z]; T_.ml = o.tu >= 0 && o.tu < g.nu(1 - chi) && g.s[1 - chi].u[(int)o.tu].ml; g.apply(chi, o, nullptr, pk, np); if (g.winner >= 0) finita(Q); } }
  else if (tipo == 3) { ok = Q.fase == TURNO && Q.att == chi && !g.s[chi].np; if (ok) fineTurno(Q); }
  if (!ok) { TAV = nullptr; OUT = "{\"errore\":\"mossa non valida\"}"; return 2; } return chiudi(); }
FUORI(stato) int stato() { OUT.clear(); statoJson(P); return OUT.size(); }
// Tutto quello che una persona puo' fare adesso: per ogni opzione i campi, poi per ogni bersaglio lato, unita', numero da fare, dadi, guardia, facce
FUORI(opzioni) int opzioni(int i) { puntatori(P); Game& g = P.g; vector<Opt> v; UMANO = true; if (P.fase == TURNO && P.att == i) { if (g.s[i].np) g.pendOptions(i, v); else for (int k = 0; k < g.nk(i); k++) if (g.s[i].hand[k]) g.options(i, k, v); } OUT = "["; for (size_t z = 0; z < v.size(); z++) { if (z) OUT += ','; int32_t w[CAMPI]; metti(v[z], w); OUT += "[["; for (int y = 0; y < CAMPI; y++) { if (y) OUT += ','; num(w[y]); } OUT += "],["; Hit h[24]; const int n = v[z].k == HUNKER || v[z].k == SKIP ? 0 : g.attacks(i, v[z], h); for (int y = 0; y < n; y++) { if (y) OUT += ','; OUT += '['; num(h[y].j); OUT += ','; num(h[y].u); OUT += ','; num(h[y].tn); OUT += ','; num(h[y].dice); OUT += ','; num(h[y].g); OUT += ','; num(h[y].sides); OUT += ']'; } OUT += "]]"; } OUT += ']'; UMANO = false; return v.size(); }
// Le carte che un'azione puo' prendere dalla riserva (o, con Rebirth, da quelle uscite dal gioco)
FUORI(reclutabili) int reclutabili(int i, int kind, int sq) { OUT = "["; Game& g = P.g; bool p = true; for (int k = 0; k < g.nk(i); k++) if (g.recruitable(i, k, kind, sq)) { if (!p) OUT += ','; p = false; OUT += '['; num(k); OUT += ','; num(kind == REBIRTH ? g.s[i].gone[k] : g.s[i].supply[k]); OUT += ']'; } OUT += ']'; return OUT.size(); }
// ---- il bot
// Chi gioca da poco: prende le carte della mano come vengono, e per ogni carta di solito vede l'azione buona, a volte la seconda o la terza. Le mosse sono sempre sensate, ma manca il piano.
// ordine: quante volte su mille comincia dalla carta giusta; errore: quante volte su mille passa all'azione (o al bersaglio) successiva
struct Mano { int ordine, errore; }; static Mano PROVA_MANO{500, 300};
static Mano mano(int liv) { return liv == 0 ? Mano{0, 380} : liv == 1 ? Mano{0, 120} : liv == 9 ? PROVA_MANO : Mano{1000, 0}; }
static bool inesperto(Player& p, const Game& g, int i, Mano q, Opt& o) { vector<Player::Sc> sc; p.scored(g, i, sc); vector<int> carte; for (auto& z : sc) if (std::find(carte.begin(), carte.end(), (int)z.o.card) == carte.end()) carte.push_back(z.o.card);
  for (size_t z = 0; z < carte.size(); z++) if (p.rng.below(1000) >= q.ordine) std::swap(carte[z], carte[z + p.rng.below(carte.size() - z)]);
  for (int k : carte) { vector<vector<const Player::Sc*>> az; for (auto& z : sc) if (z.o.card == k && z.o.k != HUNKER && z.o.k != READYSELF) { size_t y = 0; for (; y < az.size(); y++) if (az[y][0]->o.ai == z.o.ai && az[y][0]->o.up == z.o.up && az[y][0]->o.ru == z.o.ru) break; if (y == az.size()) az.push_back({}); az[y].push_back(&z); }      // per ogni azione della carta, i suoi modi dal migliore al peggiore
    if (az.empty() || az[0][0]->v < -.05) continue; size_t y = 0; while (y + 1 < az.size() && az[y + 1][0]->v > -2 && p.rng.below(1000) < q.errore) y++; size_t x = 0; while (x + 1 < az[y].size() && x < 3 && p.rng.below(1000) < q.errore) x++; if (az[y][x]->v < -2) x = 0; o = az[y][x]->o; return true; }
  for (auto& z : sc) if (z.v > -.05) { o = z.o; return true; } return false; }
// quanto vale per il bot ogni mossa che puo' fare adesso, da sola: [[campi, valore in millesimi], ...]. Solo per capire perche' sceglie
FUORI(opzioni_tutte) int opzioni_tutte(int i) { TUTTE = true; const int n = opzioni(i); TUTTE = false; return n; }      // con ogni strada, anche quelle che valgono uguale: per controllare quella disegnata a mano
FUORI(valori) int valori(int i, int liv) { puntatori(P); tabelle(P.g.s[0].f); tabelle(P.g.s[1].f); Game g = nascosta(P, i); Player p(vero(g.s[i].f, g.sc, liv), 1); p.rng = P.rb[i]; p.resalt(); p.prep(g, i); vector<Player::Sc> sc; p.scored(g, i, sc); OUT = "["; for (size_t z = 0; z < sc.size(); z++) { if (z) OUT += ','; int32_t w[CAMPI]; metti(sc[z].o, w); OUT += "[["; for (int y = 0; y < CAMPI; y++) { if (y) OUT += ','; num(w[y]); } OUT += "],"; num((int)std::lround(sc[z].v * 1000)); OUT += ']'; } OUT += ']'; return OUT.size(); }
FUORI(prova_mano) void prova_mano(int ordine, int errore) { PROVA_MANO = {ordine, errore}; }
FUORI(prova_due) void prova_due(int centesimi, int lock, int op) { PROVA_DUE = centesimi / 100.0; PROVA_LOCK = lock; PROVA_OP = op; }
// Il bot non deve sapere niente che una persona al suo posto non veda. Rifa' la mossa dopo aver cambiato tutto quello che non vede: la mano e il mazzo del nemico (le stesse carte, divise in un altro modo), la sua offerta, la prima carta del mazzo, i dadi che verranno. 1 se sceglie la stessa cosa
FUORI(prova_nascosto) int prova_nascosto(int i, int liv, int seme);
FUORI(bot_offerta) int bot_offerta(int i, int liv) { puntatori(P); tabelle(P.g.s[0].f); tabelle(P.g.s[1].f); Game x = nascosta(P, i); Player p(vero(x.s[i].f, x.sc, liv), 1); p.rng = P.rb[i]; int k = -1; const Mano q = mano(liv); if (q.errore && (int)p.rng.below(1000) < q.errore) { const int n = Game::total(x.s[i].hand, x.nk(i)); int w = n ? p.rng.below(n) : 0; for (int z = 0; z < x.nk(i) && n; z++) if (w < x.s[i].hand[z]) { k = z; break; } else w -= x.s[i].hand[z]; } if (k < 0) k = p.bid(x, i); P.rb[i] = p.rng; ricorda(p, i); return k; }
// Una mossa: scrive in IN i campi e le reclute; 0 se ha finito il turno
FUORI(bot_mossa) int bot_mossa(int i, int liv) { puntatori(P); tabelle(P.g.s[0].f); tabelle(P.g.s[1].f); Game g = nascosta(P, i); Player p(vero(g.s[i].f, g.sc, liv), 1); p.rng = P.rb[i]; p.resalt(); if (P.prs[i]) { P.pr[i].rng = &P.r; p.prep(P.pr[i], i); } Opt o; int8_t pk[4] = {-1, -1, -1, -1}; int n = 0; bool gia = p.reborn(g, i, o, pk, n);
  if (!gia) { o = Opt(); n = 0; if (!g.s[i].np && p.dark(g, i, o)) {} else if (g.s[i].np) o = p.greedy(g, i); else if (mano(liv).ordine < 1000 || mano(liv).errore) { p.prep(g, i); if (!inesperto(p, g, i, mano(liv), o)) { P.rb[i] = p.rng; ricorda(p, i); return 0; } } else if (p.st.ahead) { p.prep(g, i); if (!p.ahead(g, i, o)) { P.rb[i] = p.rng; ricorda(p, i); return 0; } } else { p.prep(g, i); if (p.plan(g, i, p.st.depth, o) < -.05) { P.rb[i] = p.rng; ricorda(p, i); return 0; } } n = p.picks(g, i, o, pk); }
  P.rb[i] = p.rng; ricorda(p, i); metti(o, IN); IN[CAMPI] = n; for (int z = 0; z < 4; z++) IN[CAMPI + 1 + z] = pk[z]; return 1; }

int prova_nascosto(int i, int liv, int seme) { const Stato prima = P; const bool offre = P.fase == OFFERTA; auto scelta = [&](vector<int32_t>& v) { v.clear(); v.push_back(offre ? bot_offerta(i, liv) : bot_mossa(i, liv)); if (!offre && v[0]) v.insert(v.end(), IN, IN + CAMPI + 1 + std::max(0, std::min(4, (int)IN[CAMPI]))); }; vector<int32_t> a, b; scelta(a); P = prima; puntatori(P);
  Rng r(seme * 6151 + 3); const int j = 1 - i; Side& e = P.g.s[j]; const Faction& f = P.g.fa(j); for (int d = 0; d < (f.two ? 2 : 1); d++) { int h = 0, m = 0; for (int k = 0; k < P.g.nk(j); k++) if (!f.two || f.c[k].dk == d) { h += e.hand[k]; e.deck[k] += e.hand[k]; e.hand[k] = 0; m += e.deck[k]; } for (; h && m; h--, m--) { int w = r.below(m), k = 0; for (;; k++) if (!f.two || f.c[k].dk == d) { if (w < e.deck[k]) break; w -= e.deck[k]; } e.deck[k]--; e.hand[k]++; } }
  e.top = -1; if (offre && P.off[j] >= 0) { for (int k = 0; k < P.g.nk(j); k++) if (e.hand[k]) P.off[j] = k; } P.r = Rng(seme * 977 + 5); const uint64_t dadi = P.r.s; scelta(b); const bool tocca = P.r.s != dadi; P = prima; puntatori(P); return tocca ? -1 : a == b; }

// ---- prove: la stessa partita di pg.cpp, con la stessa impronta (fp=)
static uint64_t mescola(uint64_t h, const void* p, size_t n) { for (size_t z = 0; z < n; z++) h = (h ^ ((const uint8_t*)p)[z]) * 1099511628211ULL; return h; }
static uint64_t improntaStato(const Game& g, uint64_t h) { for (int i = 0; i < 2; i++) { const Side& a = g.s[i]; for (auto z : {a.deck, a.disc, a.hand, a.play, a.supply, a.gone}) h = mescola(h, z, K); h = mescola(h, a.mk, TN); for (auto& u : a.u) { h = mescola(h, &u.t, 1); h = mescola(h, &u.rout, 1); } } h = mescola(h, &g.winner, 1); return mescola(h, &g.round, 2); }
static void uscita64(uint64_t h, int vince) { char b[64]; snprintf(b, 64, "%d %llx", vince, (unsigned long long)h); OUT = b; }
FUORI(prova_partita) int prova_partita(int sc, int a, int b, int seme, int log) { avvia(1); tabelle(a); tabelle(b); Rng r(seme * 7919 + sc * 104729 + a * 31 + b * 977 + 1); Game g; Log l; g.setup(sc, a, b, r); g.log = log ? &l : nullptr; Player p(stile(a, sc, 2), seme * 31 + 7), w(stile(b, sc, 2), seme * 37 + 11); playGame(g, p, w, [](Game&, int) {}); uint64_t h = 1469598103934665603ULL; if (log) for (auto& kv : l.c) { h = mescola(h, kv.first.data(), kv.first.size()); h = mescola(h, &kv.second, 8); } uscita64(improntaStato(g, h), g.winner); return g.round; }
// la stessa partita, giocata un comando alla volta come online
FUORI(prova_passi) int prova_passi(int sc, int a, int b, int seme) { avvia(1); const int ns = NASCONDI; NASCONDI = 0; Q = Stato(); Q.r = Rng(seme * 7919 + sc * 104729 + a * 31 + b * 977 + 1); T_.inizia(0, 0); TAV = &T_; Q.g.setup(sc, a, b, Q.r); puntatori(Q); Q.rb[0] = Player(Style(), seme * 31 + 7).rng; Q.rb[1] = Player(Style(), seme * 37 + 11).rng; nuovoRound(Q); chiudi();
  for (int z = 0; z < 100000 && P.fase != FINITA; z++) { if (P.fase == OFFERTA) { int k[2]; for (int i = 0; i < 2; i++) k[i] = P.off[i] == -2 ? bot_offerta(i, 2) : -9; bool f = false; for (int i = 0; i < 2; i++) if (k[i] != -9) { IN[0] = k[i]; if (comando(1, i, 0)) return -1; f = true; } if (!f && comando(4, 0, 0)) return -1; } else { const int i = P.att; if (bot_mossa(i, 2)) { if (comando(2, i, 0)) return -1; } else if (comando(3, i, 0)) return -1; } } NASCONDI = ns; uscita64(improntaStato(P.g, 1469598103934665603ULL), P.g.winner); return P.g.round; }

// ---- banco di prova delle regole (prove/banco.mjs): mette a mano una posizione e i prossimi dadi. Nel gioco non lo chiama nessuno
FUORI(banco) int banco(int cosa, int i, int a, int b, int c) { puntatori(P); Game& g = P.g; if (i < 0 || i > 1) return -1; Side& s = g.s[i]; const int n = g.N(), nk = g.nk(i), nu = g.nu(i);
  switch (cosa) {
    case 0: { const int8_t f = s.f, d = s.die; s = Side(); s.f = f; s.die = d; for (int k = 0; k < nk; k++) s.supply[k] = g.cd(i, k).n; s.res = f == ORK; g.mines[i] = 0; g.winner = -1; g.reason = 0; return 0; }      // un lato vuoto: niente pedine ne' segnalini, tutte le carte in riserva
    case 1: { if (a < 0 || a >= nu) return -1; Unit& u = s.u[a]; switch (b) { case 0: u.t = c; break; case 1: u.sup = c; break; case 2: u.rout = c; break; case 3: u.armor = c; break; case 4: u.juice = c; break; case 5: u.pb = c; break; case 6: u.poison = c; break; case 7: u.watch = c; break; case 8: u.smoke = c; break; case 9: u.marks = c; break; case 10: u.ml = c; break; case 11: u.hit = c; break; case 12: u.trench = c; break; default: return -1; } return 0; }
    case 2: if (a < 0 || a >= n) return -1; s.mk[a] = b; return 0;
    case 3: { if (a < 0 || a >= nk || b < 0 || b > 5) return -1; uint8_t* z[6] = {s.deck, s.disc, s.hand, s.play, s.supply, s.gone}; const int d = c - z[b][a]; z[b][a] = c; if (b != 4) s.supply[a] = std::max(0, s.supply[a] - d); return 0; }      // le carte si prendono dalla riserva
    case 4: switch (a) { case 0: s.die = b; break; case 1: s.upused = b; break; case 2: s.bid = b; break; case 3: s.oath = b; break; case 4: s.oathb = b; break; case 5: s.res = b; break; case 6: s.plus1 = b; break; case 7: s.bg = b; break; case 8: s.score = b; break; case 9: s.mines = b; break; case 10: s.mines2 = b; break; case 11: s.gate = b; break; case 12: s.top = b; break; case 13: s.asc = b; break; case 14: s.stage = b; break; case 15: s.pact = b; break; case 16: s.surge = b; break; case 17: s.noup = b; break; case 18: s.smoke = b; break; case 19: s.portals = b; break; default: return -1; } return 0;
    case 5: switch (a) { case 0: g.round = b; break; case 1: g.init = b; break; case 2: g.bval = b; break; case 3: P.fase = b; break; case 4: P.att = b; g.me = b < 0 ? 0 : b; break; case 5: P.ord = b; break; case 6: g.winner = b; break; case 7: for (int z = 0; z < 2; z++) { const int lm = g.fa(z).lm; P.off[z] = lm >= 0 && g.s[z].hand[lm] ? lm : Game::total(g.s[z].hand, g.nk(z)) ? -2 : -1; } break; case 8: g.check(); break; default: return -1; } return 0;
    case 6: { const int e = SC[g.sc].ed[a][b]; if (e < 0) return -1; if (c) g.mines[i] |= MM(1) << e; else g.mines[i] &= ~(MM(1) << e); return 0; }
    case 7: TRUCCO_N = std::max(0, std::min(a, 64)); TRUCCO_I = 0; for (int z = 0; z < TRUCCO_N; z++) TRUCCO[z] = IN[z]; return 0;
    case 8: FATI_N = std::max(0, std::min(a, 8)); FATI_I = 0; for (int z = 0; z < FATI_N; z++) FATI[z] = IN[z]; return 0; }
  return -1; }
