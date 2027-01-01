// Rules engine: rulebook, quick reference, Card List and scenario book as read on 30 December 2026. Points the rules leave open are in RULES or
// marked DEFAULT; the README lists them.
// Unofficial pitch prototype. Warhammer 40,000 and all faction and unit names are trademarks of Games Workshop Ltd.
// Undaunted is a trademark of Osprey Games. No affiliation or endorsement is implied. No text or image of theirs is used.
#pragma once
#include "data.hpp"
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <random>

typedef unsigned __int128 MM;      // playground: mined edges of maps with more than 64 edges
static const int K = 40, UN = 16, TN = 32, GATE = 20;      // UN: counters of one side, a unit with several counters takes one for each. GATE: "unit" number of a Portal as the target of an attack (GATE + step for Ride Through)
typedef uint64_t Mask;                                      // planning: the units that are hit, bit u + 32 j
struct Rules {
  int reanimation = 2, fallen = 2;     // Ruler distance
  int sc2_target = 0;                  // 0: the scenario's 20
  int out_of_cards = 1;                // no unit card in deck, hand and discard pile loses
  int cards_rout = 1;                  // Capture the flag: no unit card left counts as a Full Rout, points decide
  int control_blocked = 1;              // manual (Stalingrad). 0: draft of 26 December, Control works with enemies on the tile
  int hand_last_nec = 0;                // what-if: Necrons lose cards from the hand last
  int sc2_mode = 0;                     // scenario 2, defender: 0 round limit, 1 a point each round for each own unit on the objectives, 2 a point for each hit
  int suppress_waaagh = 0;             // DEFAULT: Suppress actions are not attack actions
  int smoke_forever = 0;               // C2: Smoke lasts until its owner's next turn
  int waaagh_decay = 1, waaagh_cap = 8, waaagh_cap_alone = 4;
  int waaagh_units = 1;                // 1 Waaagh! for each enemy unit an attack targets (the author, 29 December night); 0: 1 for each attack action, as before
  int charge_two_units = 0;            // G1: 1 = the two Charges of the Waaagh! card need two units
  int reb_disc = 2;                    // Rebirth puts the cards in the hand (2, rule of 29 December); before: in the supply (0); test: in the discard pile (1)
  int reb_hero = 0;                    // rule: Rebirth never takes the hero (test: 1)
  int reb_at = 6;                      // test: Pain level of Rebirth 2 (3: swapped with Inspire 2)
  int save6 = 0;                       // test: with at least this many Control cards lost, the Drukhari player keeps Pain for Rebirth
  int torment_reset = 1;               // Torment goes back to 0 (0: pays only the level used)
  int max_rounds = 300;
  int draw[NFAC] = {4, 4, 4, 4, 4, 4, 4, 4, 4};
  int draw_mass = 3, draw_cmd = 1;       // two-deck factions: cards drawn each round from the mass deck and from the command deck
  int tile_limit = 5;                    // counters of one faction in a tile (SUMMARY, point 138)
  int synapse = 1, vox = 1;              // what-if: 0 switches the rule off
  int pact_free = 0, portal_move = 0, juice_plus = 0;   // what-if: Dark Pact leaves its card in the hand for one more action; every Move treats Portal tiles as adjacent; a unit with Fighting Juice gets +1 to its Attack and Melee Attack dice
  int mark_shield = 0, mark_plus = 0, juice_pay = 0;   // what-if: a hit removes a Mark instead of a card; a unit with Marks gets +1 to its Attack and Melee Attack dice; Fighting Juice costs a card only if it stopped a hit
  int free_marks = 0;                  // what-if: a hit does not remove Marks
  int control_scouted = 1;             // the manual flips your marker, so Control needs your marker on the tile already
  int start_stage = 0;                 // what-if: Ascensions already done when the game starts
  int pact_draw = 0, asc_bolster = 0;    // what-if: Dark Pact also draws a card; an Ascension also recruits black cards of that unit into the discard pile
  int fav1 = 3, fav2 = 5, need_less = 0; // Favor for 1 and 2 Marks; what-if: fewer Marks for each Ascension
  int hero_entry = 1;                  // Vindicare Assassin, point 218: also in or next to the tile of a Commissar or of a Control unit of his side, never on an objective. 0: only at the deployment tile
  int spawn_disc = 2, spawn_chain = 1, syn_each = 0, vox_ctl = 0, cmd_chain = 0, draw_sgt = 0, sup_nosyn = 0, surge_next = 0, rout_rec = 0, sgt_out = 0, syn_gmove = 1, syn_inst = 0, tyr_cmd = 0, cmd_back = 0, tyr_mass = 0, nolm = 0, regrow = 0, all_gm = 1, am_mass = 0, am_cmd = 0, die8 = 0;      // die8: units with several counters roll d8. 1: an 8 always hits; 2: it does not, bonuses count; 3: as 2, and Together gives +1 to the result in the place of 1 more die      // playground
  int marker_range = 0;                // what-if: Markerlight ignores the range symbol too
  int libro = 0;                       // online: 1 where the simulator plays something else than the rulebook or the scenario book (heavy weapons start on HW, Group Move removes the Markerlight of every counter that moves, a Drop Pod never lands on an objective, Control closes a Portal whatever units are there, no Despoil on a marker that cannot be taken back, the unit that enters counts in Outnumbered). The simulator keeps 0. Scenario 15 has no strikes since 1 January 2027, whatever this says
} RULES;

static int TRUCCO[64], TRUCCO_N = 0, TRUCCO_I = 0;      // tests of the rules: the next d10 results. Empty in every game
struct Rng { uint64_t s; uint32_t next() { s ^= s << 13; s ^= s >> 7; s ^= s << 17; return (uint32_t)((s * 0x2545F4914F6CDD1DULL) >> 32); }
  int below(int n) { return (int)(((uint64_t)next() * n) >> 32); } int d10() { return TRUCCO_I < TRUCCO_N ? TRUCCO[TRUCCO_I++] : below(10) + 1; }
  Rng(uint64_t x = 1) { s = x * 0x9E3779B97F4A7C15ULL + 0x1234567; if (!s) s = 1; for (int i = 0; i < 8; i++) next(); } };

struct Unit { int8_t t = -1; uint8_t sup = 0, rout = 0, armor = 0, juice = 0, pb = 0; int8_t poison = 0, watch = -1; uint8_t smoke = 0, force = 0, marks = 0, ml = 0, hit = 0, trench = 0; };   // marks: Chaos; ml: Markerlight on the unit; hit: hit this turn (several counters); trench: Trench token
struct Pend { int8_t type, card, x; };      // type 0 repeated card (x = +1, or 16 for 1 more die), 1 forced card (x = 1: from a Commissar), 2 WAAAGH! uses left, 3 second Charge, 4 second Portal (x = first tile), 5 Foresight: a card to put back, 6 Order: units still to order, 7 Synaptic Surge: a sergeant to move
enum { P_INSP, P_FORCE, P_WAAAGH, P_CHARGE, P_PORTAL, P_FORE, P_ORDER, P_SURGE, P_REPO };      // P_REPO, online and for a person only: the movement of a Reposition is chosen after the dice of its attack (x = the unit, + 32 if it is forced and has to be suppressed after moving)
struct Side {
  uint8_t deck[K] = {0}, disc[K] = {0}, hand[K] = {0}, play[K] = {0}, supply[K] = {0}, gone[K] = {0};
  Unit u[UN]; uint8_t mk[TN] = {0};          // markers: 0 none, 1 scouted, 2 controlled
  int8_t f = 0, die = 0, upused = 0, bid = -1, oath = -1, oathb = 0, res = 0, plus1 = 0, bg = 0, np = 0;
  uint32_t smoke = 0, portals = 0; uint16_t drop = 0, cmdin = 0; int16_t score = 0; uint8_t mines = 0, mines2 = 0, gate = 0; int8_t top = -1;   // mines used by squad A, B; Aeldari: a unit went through a Portal this turn, card known to be on top of the deck
  uint16_t asc = 0; uint8_t stage = 0, pact = 0;             // Chaos: ascended units, Ascensions done, Dark Pact used
  uint8_t surge = 0, noup = 0; int8_t ordt = -1, ordq = 0, ordv = 0; uint16_t ordm = 0;      // Synaptic Surge this round; Shadow in the Warp on this side; Order: tile it comes from, squad, Vox needed, units already ordered
  Pend p[14];
  int cnt(int k) const { return deck[k] + disc[k] + hand[k] + play[k] + (bid == k); }
};
struct Opt { int8_t k = SKIP, card = -1, u = -1, place = -1, x = 0, lo = 0, hi = 9, sq = 0, tu = -1, tt = -1, ct = -1, np = 0, k2 = -1, x2 = 0, rem = 0, cost = 0, src = -1; int8_t path[3] = {-1,-1,-1};
  uint16_t mask = 0; bool up = false, tor = false, pend = false, port = false, mv = false; int8_t extra = 0; int8_t ai = -1, ru = -1, ris = 0; };      // online: printed action and Fate Die line it comes from, dangers on its road
  //      // mv: the attack comes after a move into the tile
struct Hit { int8_t j, u; int tn, dice; bool g = false; int sides = 10; };      // g: a guard takes the attack on its hero

struct Log { std::map<string, double> c; void add(const string& s, double v = 1) { c[s] += v; } };
static const char* RN[] = {"none", "objectives", "full rout", "held objectives", "out of cards", "no result"};

// ---- Online (31 December 2026): the choices of a person and the events to show. In the simulator, and while a simulated player plans, TAV is null: every choice is the default one and nothing is told.
// D_: questions. E_: events, with the numbers that follow the kind
enum { D_DADI, D_CARTA, D_GUARDIA, D_SPOSTA, D_GRUPPO, D_ASCESA, D_EVACUA, D_STRIKE, D_VARIANTE, D_INGRESSO };      // D_STRIKE and E_STRIKE: only in the games saved before 1 January 2027
enum { E_PASSO, E_ENTRA, E_LASCIA, E_MINA, E_MINAVIA, E_OVERWATCH, E_BERSAGLIO, E_PERSA, E_ASSORBE, E_ROTTA, E_CADUTA, E_RITORNO, E_ELIMINATA, E_EROE, E_SOPPRESSA, E_SPOSTATA, E_ESPLORA, E_FOG, E_CONTROLLO, E_CHIUSO, E_PESCA, E_MESCOLA, E_RECLUTA, E_RIALZA, E_ASCESA, E_EVACUA, E_STRIKE, E_PUNTI, E_MORALE, E_INDIETRO, E_PEDINA, E_JUICE, E_OVERLOAD, E_FUORIROTTA, E_ATTACCO, E_TOLTA };
struct Game; struct Tavolo { virtual int scegli(const Game&, int, int, const int*, int, int df, int = 0, int = 0) { return df; } virtual int guarda() const { return -1; } virtual bool umano(int) const { return false; } virtual void ev(const Game&, int, int = 0, int = 0, int = 0, int = 0, int = 0) {} virtual void tiro(const Game&, int, int, int, int, int) {} virtual void dadi(const Game&, int, int, int, int, const int8_t*, bool) {} };
static Tavolo* TAV = nullptr;
static bool TUTTE = false;      // every single road, also those that are worth the same: only to check the one a person has drawn by hand
static bool UMANO = false;      // the options are being listed for a person: every legal choice, not only the ones a simulated player would look at
struct Viewer { virtual void draw(const Game&) {} virtual void bid(const Game&, const int*) {} virtual void card(const Game&, const Game&, int, const Opt&, const int8_t*, int) {} virtual void end(const Game&, int) {} virtual void round(const Game&) {} virtual void dice(int, int, int, int, const int8_t*, bool) {} };
static Viewer* VIEW = nullptr;      // shows a game while it is played; the series do not use it
struct Game {
  Side s[2]; int8_t sc = 0, init = 0, winner = -1, reason = 0; int16_t round = 0; MM mines[2] = {0,0}; int8_t bval = 0; int8_t dz[2] = {-1, -1};   // mined edges, extra value of the beacon
  Rng* rng = nullptr; Log* log = nullptr; const Mask* force = nullptr;       // force: bit u + 32 j

  int dep(int i, int k) const { return i == 0 && dz[k] >= 0 ? dz[k] : SC[sc].deploy[i][k]; }     // entry tiles; a parachute drop sets those of side 0 for the game
  int N() const { return SC[sc].n; }
  int dist(int a, int b) const { return SC[sc].d[a][b]; }
  int adj(int t, int* o) const { const Scen& q = SC[sc]; for (int z = 0; z < q.na[t]; z++) o[z] = q.ad[t][z]; return q.na[t]; }
  int pts(int t) const { return SC[sc].pts[t] + (t == SC[sc].beacon ? bval : 0); } int cover(int t) const { return SC[sc].cover[t]; }
  const Faction& fa(int i) const { return F[(int)s[i].f]; }
  const Card& cd(int i, int k) const { const Faction& q = fa(i); const Card& c = q.c[k]; return s[i].asc && c.u >= 0 && ((s[i].asc >> c.u) & 1) ? q.alt[k] : c; }
  const UnitInfo& ui(int i, int u) const { return (s[i].asc >> u) & 1 ? fa(i).altu[u] : fa(i).u[u]; }
  int nu(int i) const { return fa(i).u.size(); } int nk(int i) const { return fa(i).c.size(); }
  int fog(int i) const { return nk(i) - 1; }
  bool on(int i, int u) const { return s[i].u[u].t >= 0; }
  void note(int i, const string& x, double v = 1) { if (log) log->add(string(i ? "1|" : "0|") + x, v); }
  int op(int i) const { int n = 0; for (int t = 0; t < N(); t++) if (s[i].mk[t] == 2) n += pts(t); return n; }
  int ruler(int i) const { return s[i].f == NEC ? 0 : -1; }                       // unit 0 of the Necrons is the Ruler
  int weird(int i) const { static int w = F[ORK].unit("Weirdboy"); return s[i].f == ORK ? w : -1; }
  bool weirdOn(int i) const { int w = weird(i); return w >= 0 && on(i, w); }
  bool nearRuler(int i, int t, int r) const { return s[i].f == NEC && on(i, 0) && dist(s[i].u[0].t, t) <= r; }
  bool ownAt(int i, int t) const { for (int u = 0; u < nu(i); u++) if (s[i].u[u].t == t) return true; return false; }
  int cap(int i) const { return s[i].f == ORK ? (weirdOn(i) ? RULES.waaagh_cap : RULES.waaagh_cap_alone) : 6; }

  // ---- units with several counters, Synapse and Vox
  int G(int i, int u) const { return fa(i).u[u].grp; }                                  // first slot of the unit: the one its cards name
  int slotsOn(int i, int l, int* o) const { int n = 0, m = fa(i).u[l].slots; for (int z = 0; z < m; z++) if (on(i, l + z)) o[n++] = l + z; return n; }
  int counters(int i, int l) const { int o[4]; return slotsOn(i, l, o); }
  int freeSlot(int i, int l) const { for (int z = 0; z < fa(i).u[l].slots; z++) if (!on(i, l + z)) return l + z; return -1; }
  int routedOf(int i, int l) const { for (int z = 0; z < fa(i).u[l].slots; z++) if (on(i, l + z) && s[i].u[l + z].rout) return l + z; return -1; }
  int brood(int i, int sq) const { for (int u = 0; u < nu(i); u++) { const UnitInfo& q = fa(i).u[u]; if (q.slots > 1 && q.grp == u && (q.sq & sq)) return u; } return -1; }      // the unit with several counters of a squad
  mutable int8_t ghi = -1, ght = -1;      // while the options of a unit that enters the board are listed, its counter already counts in the tile it enters
  int crowd(int i, int t) const { int n = i == ghi && t == ght; for (int u = 0; u < nu(i); u++) n += s[i].u[u].t == t; return n; }
  bool room(int i, int t, int n = 1) const { return crowd(i, t) + n <= RULES.tile_limit; }      // tile limit: checked where a counter stops or is placed, not on the way
  int key(int i, int u) const { int q = fa(i).u[u].sq; return q ? q : NOSQ_; }
  // a unit that gives Synapse or Vox to this squad, within its range of the tile. DEFAULT: a routed unit gives none
  bool givesAt(int i, int k, int t) const { const Side& a = s[i]; for (int g = 0; g < nu(i); g++) { const UnitInfo& q = fa(i).u[g]; if (q.give && (q.gsq & k) && on(i, g) && !a.u[g].rout && !(RULES.sup_nosyn && a.u[g].sup) && dist(a.u[g].t, t) <= q.give) return true; } return false; }
  bool inSyn(int i, int u) const { const UnitInfo& q = fa(i).u[u]; if (!q.syn || !RULES.synapse || s[i].surge) return true; if (RULES.syn_each) { if (!on(i, u)) return false; int t = s[i].u[u].t; if (givesAt(i, key(i, u), t)) return true; if (RULES.syn_each == 2) for (int z = 0; z < q.slots; z++) { int w = q.grp + z; if (w != u && on(i, w) && dist(s[i].u[w].t, t) <= 1 && givesAt(i, key(i, u), s[i].u[w].t)) return true; } return false; } for (int z = 0; z < q.slots; z++) if (on(i, q.grp + z) && givesAt(i, key(i, u), s[i].u[q.grp + z].t)) return true; return false; }      // a unit is in Synapse if any one of its counters is
  bool inVox(int i, int u) const { const UnitInfo& q = fa(i).u[u]; if (!q.vox || !RULES.vox) return true; if (!on(i, u)) return false; int t = s[i].u[u].t; if (givesAt(i, q.sq, t)) return true;
    for (int z = 0; z < q.slots; z++) { int w = q.grp + z; if (w != u && on(i, w) && dist(s[i].u[w].t, t) <= 1 && givesAt(i, q.sq, s[i].u[w].t)) return true; } return false; }      // or the other counter is in Vox, in the same tile or an adjacent one
  bool stealthy(int j, int u) const { const UnitInfo& q = ui(j, u); return q.stealth && (q.syn != 2 || inSyn(j, u)); }      // Von Ryan's Leapers lose Stealth outside Synapse
  // Together: counters of the unit that are not suppressed, in the same tile and in adjacent tiles (in the tile only, against an attack made after moving into it)
  int together(int i, int u, bool tileOnly = false) const { const UnitInfo& q = fa(i).u[u]; if (q.slots < 2 || !on(i, u)) return 1; if ((q.syn && !inSyn(i, u)) || (q.vox && !inVox(i, u))) return 1; int n = 0, t = s[i].u[u].t; for (int z = 0; z < q.slots; z++) { int w = q.grp + z; if (on(i, w) && !s[i].u[w].sup && dist(s[i].u[w].t, t) <= (tileOnly ? 0 : 1)) n++; } return n; }
  int tdef(int j, int u, int k, bool movedIn) const { if (fa(j).u[u].slots < 2 || k == BOMB || k == GRENADE) return 0; return together(j, u, charges(k) || k == CUT || (k == MELEE && movedIn)) >= 2; }      // +1 Defense with two counters; not against Blast, Bomb and Grenade
  int tdie(int i, int u) const { if (u < 0 || fa(i).u[u].slots < 2) return 0; return together(i, u) >= (s[i].f == TYR ? 3 : 2); }      // +1 attack die: Guardsmen with two counters, a brood with three
  // the sergeants with a counter of the two-deck factions: recruiting their card does not remove the rout marker, playing it does (the author, 30 December)
  int ups(int i) const { int n = 0; for (int u = 0; u < nu(i); u++) n += leader(i, u) && on(i, u) && !s[i].u[u].rout && !(RULES.sup_nosyn && s[i].u[u].sup); return n; }      // playground: sergeants with a counter that are on the board and not routed
  bool leader(int i, int u) const { const UnitInfo& q = fa(i).u[u]; return q.comm || (q.sgt && q.cat == SERGEANT); }
  // Low Morale. Tyranids: no sergeant or hero counter on the board. Astra Militarum: every Commissar counter on the board is routed (DEFAULT: also when none is on the board)
  bool lowMorale(int i) const { const Side& a = s[i]; if (a.f == TYR) { for (int u = 0; u < nu(i); u++) if (fa(i).u[u].sgt && on(i, u) && !a.u[u].rout) return false; return true; } if (a.f == AM) { for (int u = 0; u < nu(i); u++) if (fa(i).u[u].comm && on(i, u) && !a.u[u].rout) return false; return true; } return false; }
  void morale() { for (int i = 0; i < 2; i++) { int lm = fa(i).lm; if (lm >= 0 && !(RULES.nolm == 1 && s[i].f == TYR) && s[i].supply[lm] && lowMorale(i)) { s[i].supply[lm]--; s[i].deck[lm]++; note(i, "Low Morale entered"); if (TAV) TAV->ev(*this, E_MORALE, i, 1); } } }

  // ---- cards. Zones are counts: a random card of the deck is the top of a shuffled deck
  static int total(const uint8_t* z, int n) { int t = 0; for (int i = 0; i < n; i++) t += z[i]; return t; }
  int draw(int i, int n, int d = 0) { Side& a = s[i]; int last = -1; const Faction& q = fa(i); if (q.two) return draw2(i, n, d);
    while (n-- > 0) { int t = total(a.deck, nk(i));
      if (!t) { memcpy(a.deck, a.disc, K); memset(a.disc, 0, K); t = total(a.deck, nk(i)); if (!t) return last; if (TAV) TAV->ev(*this, E_MESCOLA, i, 0, t); }
      int r = rng->below(t), k = 0; if (a.top >= 0 && a.deck[a.top]) { a.deck[a.top]--; a.hand[a.top]++; last = a.top; if (TAV) TAV->ev(*this, E_PESCA, i, last, 0); a.top = -1; continue; } a.top = -1; while (r >= a.deck[k]) r -= a.deck[k++]; a.deck[k]--; a.hand[k]++; last = k; if (TAV) TAV->ev(*this, E_PESCA, i, k, 0); } return last; }
  // two decks, each with its own discard pile: d 0 the mass deck (Swarm, Troops), 1 the command deck (Synapse, Command). Low Morale drawn when it no longer holds goes back to the supply and another card is drawn
  int deckTotal(int i, const uint8_t* z, int d) const { const Faction& q = fa(i); int t = 0; for (int k = 0; k < nk(i); k++) if (q.c[k].dk == d) t += z[k]; return t; }
  int pescabili(int i, int d) const { const Side& a = s[i]; return fa(i).two ? deckTotal(i, a.deck, d) + deckTotal(i, a.disc, d) : total(a.deck, nk(i)) + total(a.disc, nk(i)); }      // what is left to draw: the deck and the discard pile that will become the next one
  int draw2(int i, int n, int d) { Side& a = s[i]; int last = -1; const Faction& q = fa(i);
    while (n-- > 0) { int t = deckTotal(i, a.deck, d);
      if (!t) { for (int k = 0; k < nk(i); k++) if (q.c[k].dk == d) { a.deck[k] += a.disc[k]; a.disc[k] = 0; } t = deckTotal(i, a.deck, d); if (!t) return last; if (TAV) TAV->ev(*this, E_MESCOLA, i, d, t); }
      int r = rng->below(t), k = 0; for (;; k++) if (q.c[k].dk == d) { if (r < a.deck[k]) break; r -= a.deck[k]; } a.deck[k]--;
      if (k == q.lm && !lowMorale(i)) { a.supply[k]++; n++; note(i, "Low Morale removed"); if (TAV) TAV->ev(*this, E_MORALE, i, 0); continue; } a.hand[k]++; last = k; if (TAV) TAV->ev(*this, E_PESCA, i, k, d); } return last; }
  void drawHand(int i) { if (fa(i).two && s[i].f == TYR && (RULES.cmd_back || RULES.nolm == 2 || RULES.tyr_mass)) { const bool back = RULES.cmd_back && ups(i) < RULES.cmd_back; draw(i, RULES.tyr_mass ? RULES.tyr_mass : RULES.draw_mass, 0); int n = back ? 2 : RULES.tyr_cmd ? RULES.tyr_cmd : RULES.draw_cmd; note(i, back ? "rounds with the extra command card" : "rounds without the extra command card"); draw(i, n, 1); const int lm = fa(i).lm; if (RULES.nolm == 2 && lm >= 0 && s[i].hand[lm]) draw(i, 1, 1); }
    else if (fa(i).two && s[i].f == AM && RULES.am_mass) { draw(i, RULES.am_mass, 0); draw(i, RULES.am_cmd, 1); }
    else if (fa(i).two) { draw(i, RULES.draw_mass, 0); draw(i, RULES.draw_sgt ? std::min(RULES.draw_cmd, std::max(1, ups(i))) : s[i].f == TYR && RULES.tyr_cmd ? RULES.tyr_cmd : RULES.draw_cmd, 1); } else draw(i, RULES.draw[(int)s[i].f]); }
  int pmax(int i) const { return s[i].f == AEL ? 5 : 3; }
  bool gateAt(int i, int t) const { return t >= 0 && ((s[i].portals >> t) & 1); }
  bool home(int i, int t) const { return t == dep(i, 0) || t == dep(i, 1); }
  void closeGate(int j, int t) { s[j].portals &= ~(1u << t); note(j, "Portals closed"); if (TAV) TAV->ev(*this, E_CHIUSO, j, t); if (s[j].f == AEL) giveFog(j); }      // the Aeldari take 1 Fog of War
  static bool opens(int k, int hi) { return k == MELEE || charges(k) || k == PIERCE || k == DEMO || k == GRENADE || k == BOMB || k == CUT || (k == PUSHA && !hi); }      // attacks that can close a Portal
  void giveFog(int i) { Side& a = s[i]; int k = fog(i); if (a.supply[k]) { a.supply[k]--; a.disc[k]++; if (TAV) TAV->ev(*this, E_FOG, i); } }

  // ---- numbers
  bool hill(int t) const { return t >= 0 && ((SC[sc].hills >> t) & 1); }
  bool overHills(int a, int b) const { return SC[sc].hills && a != b && hill(a) && hill(b); }      // from one hill to another the Cover does not count
  int tn(int i, int j, int u, int d, bool ign, int from = -1) const { const Unit& x = s[j].u[u]; int n = ui(j, u).df; if (x.armor) n = std::max(n, x.armor == 2 ? 6 : 7); n += x.trench;
    n += d; if (!ign) { if (!ui(j, u).nocover && !overHills(from, x.t)) n += cover(x.t); if (((s[0].smoke | s[1].smoke) >> x.t) & 1) n += 2; }
    if (i != j) { n -= x.poison; if (s[i].oath == u) n -= s[i].oathb; } return n; }
  static double pHit(int t, int dice, int sides) { if (sides == 10) return pHit(t, dice); double p = std::min(1.0, std::max(RULES.die8 == 1 ? .125 : 0.0, (9 - t) / 8.0)), r = 1; for (int i = 0; i < dice; i++) r *= 1 - p; return 1 - r; }
  static double pHit(int t, int dice) { double m = 1 - std::min(1.0, std::max(0.1, (11 - t) / 10.0)), r = 1; for (int i = 0; i < dice; i++) r *= m; return 1 - r; }
  bool roll(int j, int u, int t, int dice, int sides = 10) { if (force) return (*force >> (u + 32 * j)) & 1; if (TAV) TAV->tiro(*this, j, u, t, dice, sides); bool h = false; int8_t v[12]; for (int i = 0; i < dice; i++) { int r = sides == 10 ? rng->d10() : rng->below(sides) + 1; h |= r >= t || (r == sides && (sides == 10 || RULES.die8 == 1)); if (i < 12) v[i] = r; } if (VIEW && log) VIEW->dice(j, u, t, std::min(dice, 12), v, h); if (TAV) TAV->dadi(*this, j, u, t, std::min(dice, 12), v, h); return h; }
  bool chance(int t, int dice) { if (force) return pHit(t, dice) > 0.5; if (TAV) TAV->tiro(*this, -1, -1, t, dice, 10); bool h = false; int8_t v[12]; for (int i = 0; i < dice; i++) { int r = rng->d10(); h |= r >= t || r == 10; if (i < 12) v[i] = r; } if (VIEW && log) VIEW->dice(-1, -1, t, std::min(dice, 12), v, h); if (TAV) TAV->dadi(*this, -1, -1, t, std::min(dice, 12), v, h); return h; }   // Overwatch and mines: planning takes the likelier result

  int srcTile(const Opt& o) const { int i = me; int k = o.k; if (o.src >= 0) return o.src; int here = o.place >= 0 ? o.place : (o.u >= 0 ? s[i].u[o.u].t : -1);
    if (moveFirst(k)) return o.np ? o.path[o.np - 1] : here; if (o.ct >= 0) return o.ct; return here; }
  int me = 0;
  bool eight(int i, int u) const { return RULES.die8 && u >= 0 && u < nu(i) && fa(i).two && fa(i).u[u].slots > 1; }
  int attacks(int i, const Opt& o, Hit* h) const { int n = attacks0(i, o, h); if (eight(i, o.u)) for (int z = 0; z < n; z++) { h[z].sides = 8; if (RULES.die8 == 3 && tdie(i, o.u) && h[z].dice > 1) h[z].dice--, h[z].tn--; } return n; }
  int attacks0(int i, const Opt& o, Hit* h) const { int k = o.k, n = 0, j = 1 - i; const_cast<Game*>(this)->me = i;
    if (combo(k)) k = o.k2;
    if (!((k >= ATTACK && k <= TILES) || k == JUMP || k == CUT)) return 0;
    int from = srcTile(o); const Side& a = s[i]; bool am = k == ATTACK || k == MELEE;
    int px = o.pend && a.np > 0 && a.p[a.np - 1].type == P_INSP && !suppr(k) ? a.p[a.np - 1].x : repMod, mod = px & 15, xd = (px >> 4) + tdie(i, o.u);      // xd: dice added by Together and by an Inspire that gives one
    if (suppr(k)) mod = 0; bool in = moveFirst(o.k) && (o.np || o.mv); auto td = [&](int u) { return tdef(j, u, k, in); };
    if (am && o.u >= 0) { mod += a.plus1 > 0; bool viaPortal = a.f == DRU && o.place >= 0 && ((a.portals >> o.place) & 1); mod += a.u[o.u].pb || viaPortal; mod += RULES.mark_plus && a.u[o.u].marks; } if (am && o.u >= 0 && RULES.juice_plus) mod += a.u[o.u].juice > 0;
    if (k == CUT) { for (int q = 0; q < o.np; q++) for (int u = 0; u < nu(j); u++) if (s[j].u[u].t == o.path[q] && targetable(j, u)) h[n++] = {(int8_t)j, (int8_t)u, tn(i, j, u, 0, false, o.src >= 0 ? o.src : -1), 1}; for (int q = 0; q < o.np; q++) if (gateAt(j, o.path[q])) h[n++] = {(int8_t)j, (int8_t)(GATE + q), 7, 1}; return n; }
    if (onTile(k) || k == JUMP) { int t = o.tt; int d = k == BOMB || k == JUMP ? 0 : dist(from, t);
      for (int u = 0; u < nu(j); u++) if (s[j].u[u].t == t) h[n++] = {(int8_t)j, (int8_t)u, tn(i, j, u, d, false, k == JUMP ? -1 : from) - mod + td(u), o.x + xd};
      if (k == BOMB) for (int u = 0; u < nu(i); u++) if (s[i].u[u].t == t) h[n++] = {(int8_t)i, (int8_t)u, tn(i, i, u, 0, false, from), o.x + xd};
      if (opens(k, 0) && gateAt(j, t)) h[n++] = {(int8_t)j, GATE, 7 - mod, o.x + xd}; return n; }
    if (o.port) { h[n++] = {(int8_t)j, GATE, 7 - mod + (k == PIERCE ? dist(from, o.tt) : 0), (combo(o.k) ? o.x2 : o.x) + xd}; return n; }
    int u = o.tu; if (u < 0 || !on(j, u)) return 0;
    int d = dist(from, s[j].u[u].t); if (marked(i, k, u)) d = 0; int gu = guard(j, u); if (gu >= 0) { int t = tn(i, j, gu, d, ignores(k), from) - mod + td(gu); if (a.oath == u) t -= a.oathb; if (a.oath == gu) t += a.oathb; h[n++] = {(int8_t)j, (int8_t)gu, t, (combo(o.k) ? o.x2 : o.x) + xd, true}; return n; }
    h[n++] = {(int8_t)j, (int8_t)u, tn(i, j, u, d, ignores(k), from) - mod + td(u), (combo(o.k) ? o.x2 : o.x) + xd}; return n; }
  // Bodyguards: before each attack on the hero its owner picks a guard in the tile, until a guard is hit this turn. DEFAULT: a routed unit is no guard; attacks on a tile hit each unit on its own
  int8_t fg = -1, autore = -1;      // online: the guard its owner chose for this attack; who causes the hits being worked out (he moves the units that rout), -1 the enemy
  int guards(int j, int u, int* o) const { const UnitInfo& q = ui(j, u); const Side& a = s[j]; int n = 0; if (!q.guards || a.bg) return 0; for (int x = 0; x < nu(j); x++) if (((q.gm >> x) & 1) && a.u[x].t == a.u[u].t && !a.u[x].rout) o[n++] = x; return n; }
  int guard(int j, int u) const { const UnitInfo& q = ui(j, u); const Side& a = s[j]; if (!q.guards || a.bg) return -1; if (fg >= 0 && ((q.gm >> fg) & 1) && a.u[fg].t == a.u[u].t && !a.u[fg].rout) return fg; int b = -1; double bv = -99; for (int x = 0; x < nu(j); x++) if (((q.gm >> x) & 1) && a.u[x].t == a.u[u].t && !a.u[x].rout) { int n = 0; for (int k = 0; k < nk(j); k++) if (cd(j, k).u == G(j, x)) n += a.cnt(k); double v = ui(j, x).df + .5 * std::min(n, 4) - 3 * !n; if (v > bv) bv = v, b = x; } return b; }
  bool marked(int i, int k, int u) const { return s[i].f == TAU && (k == ATTACK || k == PUSHA || k == SUPPRESS) && s[1 - i].u[u].ml; }      // the next Attack, Push Attack or Suppress ignores Distance
  int repMod = 0;
  bool targetable(int j, int u) const { return on(j, u) && !(s[j].f == NEC && s[j].u[u].rout); }
  // never suppressed: the units with no suppressed side, and the Control units in the tile of a Commissar (DEFAULT: not of a routed one)
  bool nosup(int j, int u) const { const UnitInfo& q = ui(j, u); if (q.nosupp) return true; if (s[j].f == AM && q.control) for (int g = 0; g < nu(j); g++) if (fa(j).u[g].comm && on(j, g) && !s[j].u[g].rout && s[j].u[g].t == s[j].u[u].t) return true; return false; }
  bool immune(int j, int u) const { const Unit& x = s[j].u[u]; return nosup(j, u) || x.sup || x.rout; }

  // ---- casualties
  bool suppress(int j, int u) { if (!on(j, u) || immune(j, u)) return false; s[j].u[u].sup = 1; s[j].u[u].watch = -1; note(j, "suppressed"); if (TAV) TAV->ev(*this, E_SOPPRESSA, j, u); return true; }
  void leave(int j, int u) { Side& a = s[j]; if (TAV) TAV->ev(*this, E_LASCIA, j, u, a.u[u].t); int sm = a.u[u].smoke; a.u[u] = Unit(); a.u[u].smoke = sm; if (s[1 - j].oath == u) { s[1 - j].oath = -1; s[1 - j].oathb = 0; }
    if (u == weird(j)) { if (log && a.res > 1) note(j, "waaagh lost with the Weirdboy"); a.res = 1; }
    if (u == ruler(j)) for (int x = 0; x < nu(j); x++) if (on(j, x) && a.u[x].rout) { note(j, "Fallen lost with the Ruler"); leave(j, x); } }
  void casualty(int j, int u) { if (!on(j, u)) return; Side& a = s[j]; const UnitInfo& q = ui(j, u); a.u[u].watch = -1; const int l = G(j, u); const bool more = q.slots > 1 && counters(j, l) > 1;      // l: the unit of this counter; more: it has another counter on the board
    if (a.u[u].juice) { a.u[u].juice = 2; note(j, "hits absorbed by Fighting Juice"); if (TAV) TAV->ev(*this, E_ASSORBE, j, u); return; } if (RULES.mark_shield && a.u[u].marks) { a.u[u].marks--; note(j, "hits stopped by a Mark"); return; }
    note(j, "hits taken"); if (j == 0 && SC[sc].kind == 3 && RULES.sc2_mode == 2) s[1].score++; int t = a.u[u].t;
    if (q.undying) { for (int k = 0; k < nk(j); k++) if (cd(j, k).u == l) { a.supply[k] += a.cnt(k); a.deck[k] = a.disc[k] = a.hand[k] = a.play[k] = 0; if (a.bid == k) a.bid = -1; }
      note(j, "hero deaths"); if (TAV) TAV->ev(*this, E_EROE, j, u); leave(j, u); return; }
    int lost = -1, zona = -1; bool hl = RULES.hand_last_nec && a.f == NEC; uint8_t* zs[3] = {hl ? a.disc : a.hand, hl ? a.deck : a.disc, hl ? a.hand : a.deck}; for (uint8_t* z : zs) { for (int k = 0; k < nk(j); k++) if (z[k] && cd(j, k).u == l) { zona = z == a.hand ? 0 : z == a.disc ? 1 : 2; if (TAV && !force && TAV->umano(j)) { int op[K], m = 0, tt = 0; for (int y = k; y < nk(j); y++) if (z[y] && cd(j, y).u == l) op[m++] = y, tt += z[y]; if (m > 1 || (!zona && tt > 1)) k = TAV->scegli(*this, D_CARTA, j, op, m, k, u, zona); } z[k]--; lost = k; if (z == a.deck) a.top = -1; if (z == a.hand) note(j, "lost from the hand before the turn"); break; } if (lost >= 0) break; }
    if (lost < 0 && a.bid >= 0 && cd(j, a.bid).u == l) { lost = a.bid; a.bid = -1; zona = 3; }
    if (lost >= 0) { if (a.u[u].marks && !RULES.free_marks) { a.u[u].marks--; note(j, "Marks lost to hits"); } if (nearRuler(j, t, RULES.reanimation) || (RULES.regrow && a.f == TYR && q.slots > 1 && (RULES.regrow == 2 || inSyn(j, u)))) { a.supply[lost]++; note(j, "cards back by Reanimation"); if (TAV) TAV->ev(*this, E_PERSA, j, u, lost, zona, 1); } else { a.gone[lost]++; note(j, "cards lost"); if (TAV) TAV->ev(*this, E_PERSA, j, u, lost, zona, 0); }
      if (more && a.u[u].hit) { note(j, "counters removed by a second hit"); if (TAV) TAV->ev(*this, E_PEDINA, j, u, 1); leave(j, u); } else a.u[u].hit = 1; if (RULES.sgt_out && leader(j, u) && on(j, u)) { note(j, "sergeants taken off by a hit"); leave(j, u); } return; }      // several counters: a second hit on the same counter in the same turn also removes it
    if (more) { note(j, "counters removed with no cards left"); if (TAV) TAV->ev(*this, E_PEDINA, j, u, 0); leave(j, u); return; }      // several counters: with no cards left, a hit removes the counter that was hit; the last one routs
    bool sup = false, pl = false; for (int k = 0; k < nk(j); k++) if (cd(j, k).u == l) { sup |= a.supply[k] > 0; pl |= a.play[k] > 0; }      // the author, 1 January 2027: a routed unit that is hit again is only moved again, even with no cards left anywhere
    if (!sup && !pl && !(a.u[u].rout && fa(j).rout)) { note(j, "units eliminated"); if (q.cat == HERO) note(j, "hero deaths"); if (TAV) TAV->ev(*this, E_ELIMINATA, j, u); leave(j, u); }
    else if (fa(j).rout) { if (!a.u[u].rout) note(j, "routs"); a.u[u].sup = 0; a.u[u].rout = 1; a.u[u].marks = 0; if (TAV) TAV->ev(*this, E_ROTTA, j, u); int c[8], n = back(j, t, c); shift(j, u, c, n, 0); }
    else if (nearRuler(j, t, RULES.fallen)) { if (!a.u[u].rout) note(j, "Fallen"); a.u[u].sup = 0; a.u[u].rout = 1; if (TAV) TAV->ev(*this, E_CADUTA, j, u); }
    else { note(j, "Returns"); if (q.cat == HERO) note(j, "hero deaths"); if (TAV) TAV->ev(*this, E_RITORNO, j, u); leave(j, u); } }
  int back(int j, int t, int* o) const { int a[6], n = adj(t, a), m = 0; const Scen& q = SC[sc]; if (q.gen) { auto de = [&](int x) { return std::min(dist(dep(1 - j, 0), x), dist(dep(1 - j, 1), x)); }; for (int z = 0; z < n; z++) if (de(a[z]) >= de(t)) o[m++] = a[z]; if (!m) for (int z = 0; z < n; z++) o[m++] = a[z]; return m; } if (q.square) { int h = q.deploy[j][0]; for (int z = 0; z < n; z++) { bool ok = q.kind == 0 ? dist(h, a[z]) < dist(h, t) : (j == 0 ? q.pos[a[z]] <= q.pos[t] : q.pos[a[z]] >= q.pos[t]); if (ok) o[m++] = a[z]; } return m; }
    int dir = q.side[j] > q.side[1 - j] ? 1 : -1; for (int z = 0; z < n; z++) if ((q.line[a[z]] - q.line[t]) * dir >= 0) o[m++] = a[z]; return m; }     // back or sideways, never forward
  void shift(int j, int u, const int* c, int n, int why = 1) { if (!n || !on(j, u)) return; int b = c[0];      // why: 0 rout, 1 push, 2 pull, 3 Flame
     auto key = [&](int y) { return (room(j, y) ? 0 : 1000) + pts(y) * 100 + cover(y) * 20 + y; };      // tile limit: never into a full tile; with no other tile the unit stays where it is
    for (int q = 1; q < n; q++) if (key(c[q]) < key(b)) b = c[q]; if (!room(j, b)) return; if (const int who = autore >= 0 ? autore : 1 - j; TAV && !force && TAV->umano(who)) { int op[8], m = 0; for (int q = 0; q < n; q++) if (room(j, c[q])) op[m++] = c[q]; if (m > 1) b = TAV->scegli(*this, D_SPOSTA, who, op, m, b, j * 32 + u, why); } int a = s[j].u[u].t; s[j].u[u].t = b; if (TAV) TAV->ev(*this, E_SPOSTATA, j, u, a, b, why); s[j].u[u].watch = -1; s[j].u[u].trench = 0; mine(j, u, a, b); }

  // ---- movement
  bool mine(int i, int u, int a, int b) { int e = SC[sc].ed[a][b]; if (e < 0 || !((mines[1 - i] >> e) & 1)) return true;      // mines of the enemy
    note(1 - i, "mines crossed"); if (TAV) TAV->ev(*this, E_MINA, i, u, a, b); if (!chance(ui(i, u).df, 1)) return true; mines[1 - i] &= ~(MM(1) << e); note(1 - i, "mines that hit"); if (TAV) TAV->ev(*this, E_MINAVIA, 1 - i, a, b); const int8_t au = autore; autore = 1 - i; casualty(i, u); autore = au; return false; }
  bool step(int i, int u, int t, bool fly = false) { Unit& x = s[i].u[u]; int a = x.t; x.t = t; if (TAV) TAV->ev(*this, E_PASSO, i, u, a, t, fly); if (a != t) x.trench = 0; if (!fly && !mine(i, u, a, t)) return false;
    for (int w = 0; w < nu(1 - i); w++) if (on(1 - i, w) && s[1 - i].u[w].watch == t) { note(1 - i, "Overwatch shots"); if (TAV) TAV->ev(*this, E_OVERWATCH, 1 - i, w, u, t);
      if (chance(tn(1 - i, i, u, dist(s[1 - i].u[w].t, t), false, s[1 - i].u[w].t), 3) && suppress(i, u)) return false; } return true; }
  // one tile further. A mine that hits on the edge into or out of a full tile sends the counter back to the last tile before it; after a Jump it stays where it landed. DEFAULT: the same if Overwatch stops it in a full tile
  bool hop(int i, int u, int t, bool fly, bool jump, int& safe) { Unit& x = s[i].u[u]; const int L = RULES.tile_limit; bool was = crowd(i, x.t) > L; if (!was && !((SC[sc].xx >> x.t) & 1)) safe = x.t; MM m = mines[1 - i]; bool ok = step(i, u, t, fly);
    if (!ok && !jump && on(i, u) && (crowd(i, x.t) > L || (was && mines[1 - i] != m && !x.rout))) { if (TAV && x.t != safe) TAV->ev(*this, E_INDIETRO, i, u, x.t, safe); x.t = safe; } return ok; }
  bool walk(int i, int u, const int8_t* p, int n, bool fly = false, bool jump = false) { s[i].u[u].watch = -1; if (s[i].f == AEL && !fly && !jump && on(i, u)) for (int q = 0, a = s[i].u[u].t; q < n; a = p[q++]) if (dist(a, p[q]) > 1) { s[i].gate = 1; note(i, "went through a Portal"); } int safe = s[i].u[u].t; for (int q = 0; q < n; q++) if (!on(i, u) || !hop(i, u, p[q], fly || (jump && q < n - 1), jump, safe)) return false; return true; }
  struct Path { int8_t p[3]; int8_t n = 0; int bad = 0; bool g = false; };
  void paths(int i, int from, int steps, bool free, Path* best, bool portals = false, bool fly = false) const { const Side& a = s[i]; const Side& e = s[1 - i];   // best[t].n = 0: unreachable
    for (int t = 0; t < N(); t++) best[t] = Path(); uint32_t bad = 0; for (int w = 0; w < nu(1 - i); w++) if (on(1 - i, w) && e.u[w].watch >= 0) bad |= 1u << e.u[w].watch;
    Path q[400]; int8_t at[400]; int lo = 0, hi = 1; at[0] = from; q[0] = Path();
    for (int st = 0; st < steps; st++) { int end = hi; for (; lo < end; lo++) { int x = at[lo], c[8 + TN], n; if (fly && SC[sc].xx) { n = SC[sc].naf[x]; for (int z = 0; z < n; z++) c[z] = SC[sc].adf[x][z]; } else n = adj(x, c); int plain = n; const Path cur = q[lo];
          if (portals && !(a.f == AEL && cur.g) && ((a.portals >> x) & 1)) for (int t = 0; t < N(); t++) if (t != x && ((a.portals >> t) & 1)) c[n++] = t;
          for (int z = 0; z < n; z++) { int y = c[z]; if (y == from || (!free && !a.mk[y] && !((SC[sc].xx >> y) & 1))) continue; Path np = q[lo]; np.p[np.n++] = y; np.bad += (bad >> y) & 1;
            if (z >= plain) np.g = true; if (z < plain && SC[sc].ed[x][y] >= 0) { if ((mines[1 - i] >> SC[sc].ed[x][y]) & 1) np.bad++; }
            if (best[y].n && (best[y].bad < np.bad || (best[y].bad == np.bad && best[y].n <= np.n))) continue; best[y] = np; if (hi < 400) { q[hi] = np; at[hi++] = y; } } } }
    for (int t = 0; t < N(); t++) if (best[t].n && (((SC[sc].xx >> t) & 1) || !room(i, t))) best[t] = Path(); }      // a counter may cross a full tile, not stop there
  bool flies(int i, int u) const { return SC[sc].xx && u >= 0 && ui(i, u).flying; }      // Flying: crosses impassable tiles with any action that moves it, and never stops there
  void setPath(Opt& o, const Path& p) const { memcpy(o.path, p.p, 3); o.np = p.n; }

  // For a person: every different road to a tile. Two roads differ if they cross other mined edges, enter other Overwatch tiles or use a Portal (for Ride Through, if they meet other enemies). The one without dangers comes first
  struct Via { int8_t p[3] = {-1,-1,-1}; int8_t n = 0; uint64_t f = 0; int bad = 0; };
  uint64_t rischio(int i, int x, int y, int modo, int& bad, bool cut) const { uint64_t h = 0; const Side& e = s[1 - i]; if (!modo &&      // modo: 0 across the edge, 1 through a Portal, 2 in flight
     SC[sc].ed[x][y] >= 0 && ((mines[1 - i] >> SC[sc].ed[x][y]) & 1)) h = h * 131 + 1000 + SC[sc].ed[x][y], bad++; for (int w = 0; w < nu(1 - i); w++) if (on(1 - i, w) && e.u[w].watch == y) h = h * 131 + 500 + y, bad++; if (modo == 1 && s[i].f == AEL) h = h * 131 + 400 + y, bad++; if (cut) for (int w = 0; w < nu(1 - i); w++) if (e.u[w].t == y && targetable(1 - i, w)) { h = h * 131 + 300 + y; break; } return h; }
  void vie(int i, int from, int steps, bool free, vector<Via>& out, bool portals = false, bool fly = false, bool jump = false, bool cut = false) const { const Side& a = s[i]; out.clear(); vector<std::pair<Via, bool>> q{{Via(), false}}; vector<Via> tutte;
    for (size_t z = 0; z < q.size() && z < 4000; z++) { const Via v = q[z].first; const bool g = q[z].second; const int x = v.n ? v.p[v.n - 1] : from; if (v.n && !((SC[sc].xx >> x) & 1) && room(i, x)) tutte.push_back(v); if (v.n >= steps) continue; int c[8 + TN], n; if (fly && SC[sc].xx) { n = SC[sc].naf[x]; for (int w = 0; w < n; w++) c[w] = SC[sc].adf[x][w]; } else n = adj(x, c); const int plain = n; if (portals && !(a.f == AEL && g) && ((a.portals >> x) & 1)) for (int t = 0; t < N(); t++) if (t != x && ((a.portals >> t) & 1)) c[n++] = t;
      for (int w = 0; w < n; w++) { const int y = c[w]; bool gia = y == from; for (int k = 0; k < v.n; k++) gia |= v.p[k] == y; if (gia || (!free && !a.mk[y] && !((SC[sc].xx >> y) & 1))) continue; Via u = v; u.p[u.n++] = y; if (!jump) { if (const uint64_t h = rischio(i, x, y, w < plain ? 0 : 1, u.bad, cut)) u.f = u.f * 1000003 + h; } q.push_back({u, g || w >= plain}); } }
    if (jump) for (auto& v : tutte) { const int y = v.p[v.n - 1], x = v.n > 1 ? v.p[v.n - 2] : from; for (int k = 0; k + 1 < v.n; k++) if (const uint64_t h = rischio(i, x, v.p[k], 2, v.bad, false)) v.f = v.f * 1000003 + h; if (const uint64_t h = rischio(i, x, y, 0, v.bad, false)) v.f = v.f * 1000003 + h; }
    std::stable_sort(tutte.begin(), tutte.end(), [](const Via& x, const Via& y) { return x.bad != y.bad ? x.bad < y.bad : x.n < y.n; });
    if (TUTTE) { out = tutte; return; } int per[TN] = {0}; for (auto& v : tutte) { bool gia = false; for (auto& o : out) gia |= o.p[o.n - 1] == v.p[v.n - 1] && o.f == v.f; if (!gia && per[(int)v.p[v.n - 1]]++ < 6) out.push_back(v); } }
  void setVia(Opt& o, const Via& v) const { memcpy(o.path, v.p, 3); o.np = v.n; o.ris = v.bad; }
  // Group Move X of a person: one counter at a time, where he wants, up to X tiles or not at all. sin: outside Synapse every counter must go 1 tile toward the nearest unit that gives it Synapse
  int versoSin(int i, int u, int t) const { int b = 99, kk = key(i, u); for (int g = 0; g < nu(i); g++) { const UnitInfo& q = fa(i).u[g]; if (q.give && (q.gsq & kk) && on(i, g) && !s[i].u[g].rout) b = std::min(b, dist(s[i].u[g].t, t)); } return b; }
  // one road of one counter in a single number: dangers (0 to 3), counter, how many tiles, the tiles. The dangers only tell, they do not choose: GRUPPO_V is the rest
  enum { GRUPPO_V = (1 << 22) - 1 };
  static int codice(int w, const Via& p) { return std::min(3, p.bad) << 22 | w << 18 | p.n << 15 | (p.p[0] & 31) << 10 | (p.n > 1 ? p.p[1] & 31 : 0) << 5 | (p.n > 2 ? p.p[2] & 31 : 0); }
  void gruppo(int i, int u, int x, bool sin) { const UnitInfo& q = fa(i).u[u]; const int T = sin ? 0 : -1; uint32_t fatti = 0; for (int giro = 0; giro < q.slots; giro++) { vector<int> op; vector<Via> v; vector<Via> v2[4]; for (int z = 0; z < q.slots; z++) { const int w = q.grp + z; if (!on(i, w) || ((fatti >> z) & 1) || s[i].u[w].sup || s[i].u[w].rout) continue; vie(i, s[i].u[w].t, x, false, v, false, flies(i, w)); for (auto& p : v) if (!sin || versoSin(i, u, p.p[p.n - 1]) < versoSin(i, u, s[i].u[w].t)) v2[z].push_back(p), op.push_back(w * 4096 + (int)v2[z].size() - 1); }
      if (op.empty()) return; const int def = op[0]; if (T < 0) op.push_back(-1); vector<int> cod; for (int o : op) if (o < 0) cod.push_back(-1); else { const Via& p = v2[o / 4096 - q.grp][o % 4096]; cod.push_back(codice(o / 4096, p)); } (void)def;
      // a road drawn by hand that is worth as much as one of the list, so it is not in it: it is fine if he can walk it
      if (const int a_ = TAV->guarda(); a_ >= 0) { bool c_ = false; for (int q_ : cod) c_ |= q_ >= 0 && (q_ & GRUPPO_V) == (a_ & GRUPPO_V); const int w = (a_ >> 18) & 15, z = w - q.grp; if (!c_ && z >= 0 && z < q.slots && on(i, w) && !((fatti >> z) & 1) && !s[i].u[w].sup && !s[i].u[w].rout) { TUTTE = true; vie(i, s[i].u[w].t, x, false, v, false, flies(i, w)); TUTTE = false; for (auto& p : v) if ((codice(w, p) & GRUPPO_V) == (a_ & GRUPPO_V) && (!sin || versoSin(i, u, p.p[p.n - 1]) < versoSin(i, u, s[i].u[w].t))) { cod.push_back(codice(w, p)); break; } } }
      const int k = cod.size() == 1 && T >= 0 ? cod[0] : TAV->scegli(*this, D_GRUPPO, i, cod.data(), cod.size(), T < 0 ? -1 : cod[0], u, x); if (k < 0) return; const int w = (k >> 18) & 15, n = (k >> 15) & 7; const int8_t p[3] = {(int8_t)((k >> 10) & 31), (int8_t)((k >> 5) & 31), (int8_t)(k & 31)}; fatti |= 1u << (w - q.grp); const int t0 = s[i].u[w].t; walk(i, w, p, n); if (RULES.libro && s[i].u[w].t != t0) s[i].u[w].ml = 0; note(i, "counters moved by Group Move"); } }
  // Evacuation of a person: one card of one of his units on the Pad, from the discard pile or, if there is none, from the deck; or none
  void evacua() { Side& a = s[1]; const int p = SC[sc].pad; if (p < 0 || a.mk[p] != 2) return; int op[K + 1], m = 0; for (int u = 0; u < nu(1); u++) { const Unit& x = a.u[u]; if (x.t != p || x.sup || x.rout) continue; const int g = G(1, u); bool sc_ = false; for (int k = 0; k < nk(1); k++) sc_ |= cd(1, k).u == g && a.disc[k]; for (int k = 0; k < nk(1); k++) if (cd(1, k).u == g && (sc_ ? a.disc : a.deck)[k]) { bool gia = false; for (int z = 0; z < m; z++) gia |= op[z] == k; if (!gia) op[m++] = k; } }
    if (!m) return; op[m++] = -1; const int k = TAV->scegli(*this, D_EVACUA, 1, op, m, op[0]); if (k < 0) return; const int g = cd(1, k).u; if (a.disc[k]) a.disc[k]--; else a.deck[k]--, a.top = -1; a.gone[k]++; a.score++; note(1, "cards evacuated"); int u = g; for (int w = 0; w < nu(1); w++) if (on(1, w) && G(1, w) == g && a.u[w].t == p) u = w; TAV->ev(*this, E_EVACUA, 1, u, k); bool any = false; for (int z = 0; z < nk(1); z++) any |= cd(1, z).u == g && a.cnt(z); if (!any) for (int w = 0; w < nu(1); w++) if (on(1, w) && G(1, w) == g) leave(1, w); }

  // Evacuation: Player 1 takes an objective with enemies on it if it has more units there; routed and Fallen ones do not count
  int unitsAt(int i, int t) const { int n = 0; uint32_t seen = 0; for (int u = 0; u < nu(i); u++) if (s[i].u[u].t == t && !s[i].u[u].rout) { int g = G(i, u); if (!((seen >> g) & 1)) seen |= 1u << g, n++; } return n; }
  bool outnumber(int t) const { return unitsAt(0, t) > unitsAt(1, t); }
  int entry(int i, int u, int* o) const { const Side& a = s[i]; uint32_t m = 0; int sq = ui(i, u).sq, d0 = dep(i, 0), d1 = dep(i, 1); uint32_t dm = sq == A_ ? 1u << d0 : sq == B_ ? 1u << d1 : (1u << d0) | (1u << d1); bool any = a.f == NEC && on(i, 0) && ui(i, u).name == "Flayed Ones";
    auto tiles = [&](auto ok) { uint32_t w = 0; for (int x = 0; x < nu(i); x++) if (on(i, x) && !a.u[x].rout && ok(ui(i, x))) w |= 1u << a.u[x].t; return w; };       // DEFAULT: a routed unit does not bring in recruits
    if (SC[sc].v3 && i == 1 && SC[sc].pad >= 0 && a.mk[SC[sc].pad] == 2) dm |= 1u << SC[sc].pad;      // the landing zone of the Evacuation
    if (any) m = ((1u << N()) - 1) & ~SC[sc].xx;
    else if (a.f == ORK) { if ((a.cmdin >> u) & 1) m = tiles([](const UnitInfo& q) { return q.control; }); }
    else if (a.f == DRU) m = a.portals; else if (a.f == AEL) m = a.gate ? 0 : a.portals;
    else if (a.f == TAU) { bool kr = sq == C_, own = sq && !kr; m = tiles([&](const UnitInfo& q) { return own ? (q.sq & sq) != 0 : q.control; }); if (!kr) for (int x = 0; x < nu(1 - i); x++) if (on(1 - i, x)) m &= ~(1u << s[1 - i].u[x].t); }
    else if (a.f == TYR) { if (ui(i, u).dk) m = tiles([](const UnitInfo& q) { return q.cat == HERO; }); else { m = tiles([](const UnitInfo& q) { return q.cat == SERGEANT; }); if (m) dm = 0; } }      // Swarm units in a sergeant's tile (DEFAULT: at the deployment tile while no sergeant is on the board); Synapse units at the deployment tile or with the Hive Tyrant
    else if (a.f == AM && ui(i, u).cat == HERO && RULES.hero_entry) { uint32_t w = tiles([](const UnitInfo& q) { return q.comm || q.control; }); for (int t = 0; t < N(); t++) if (((w >> t) & 1)) m |= SC[sc].nearby[t]; for (int t = 0; t < N(); t++) if (pts(t)) m &= ~(1u << t); }      // DEFAULT: also where there is an enemy and on a tile not scouted yet
    else if (a.f == AM) m = tiles([&](const UnitInfo& q) { return q.comm && (q.sq & sq) != 0; });      // at the deployment tile, or in the tile of the Commissar of their squad
    else m = tiles([&](const UnitInfo& q) { return q.control && (!sq || (q.sq & sq)); });
    m |= dm; if ((a.drop >> u) & 1) for (int t = 0; t < N(); t++) if (a.mk[t] && !(RULES.libro && pts(t))) m |= 1u << t;
    int n = 0; for (int t = 0; t < N(); t++) if (((m >> t) & 1) && (any || ((dm >> t) & 1) || !pts(t) || ownAt(i, t)) && room(i, t)) o[n++] = t; return n; }

  // ---- options
  bool fitsSq(int i, int u, int sq) const { return !sq || (ui(i, u).sq & sq); }
  static int marksFor(int f) { return f >= RULES.fav2 ? 2 : f >= RULES.fav1 ? 1 : 0; }
  int needs(int i, int u) const { return std::max(1, ui(i, u).need - RULES.need_less); }
  bool pactIn(int i, int k) const { for (auto& a : cd(i, k).a) if (a.k == PACT) return true; return false; }
  bool pactReady(int i, int k) const { const Side& a = s[i]; if (a.pact || a.res >= 5) return false; for (int q = 0; q < nk(i); q++) if (a.hand[q] - (q == k) > 0 && pactIn(i, q)) return true; return false; }      // more Favor is worth something only before the Dark Pact
  bool ascends(int i, int u) const { return on(i, u) && !s[i].u[u].rout && ui(i, u).st == s[i].stage; }
  int upIdx(int i, int k, int idx) const { const Side& a = s[i]; if (a.upused || a.noup) return -1; auto& v = cd(i, k).up; for (size_t q = 0; q < v.size(); q++) if (v[q].sym == a.die && v[q].idx == idx) return q; return -1; }
  void options(int i, int k, vector<Opt>& out) const { if (cd(i, k).cat == FOGCAT || cd(i, k).cat == LOWM) return; Opt h; h.k = HUNKER; h.card = k; out.push_back(h); cardOptions(i, k, false, out); }
  // Outside Synapse a swarm card can only Move 1 toward the nearest unit that gives it Synapse (DEFAULT: it can still stand a counter back up or hunker down, which are not actions)
  void toSynapse(int i, int k, int u, int place, int here, bool rep, vector<Opt>& out) const { const Side& a = s[i]; int kk = key(i, u), bd = 99; auto near = [&](int t) { int b = 99; for (int g = 0; g < nu(i); g++) { const UnitInfo& q = fa(i).u[g]; if (q.give && (q.gsq & kk) && on(i, g) && !a.u[g].rout) b = std::min(b, dist(a.u[g].t, t)); } return b; };
    bd = near(here); if (bd == 99) return;
    // playground (the author, 30 December 13:38): outside Synapse the card does not move one counter but all of them: a Group Move 1 toward a unit that gives Synapse
    if (RULES.syn_gmove && place < 0 && fa(i).u[u].slots > 1) { const UnitInfo& q0 = fa(i).u[u]; int first = -1; for (int z = 0; z < q0.slots && first < 0; z++) if (on(i, q0.grp + z) && !a.u[q0.grp + z].sup && !a.u[q0.grp + z].rout) first = q0.grp + z; if (u != first) return; if (UMANO) { bool puo = false; for (int z = 0; z < q0.slots; z++) if (const int w = q0.grp + z; on(i, w) && !a.u[w].sup && !a.u[w].rout) { vector<Via> v; vie(i, a.u[w].t, 1, false, v, false, flies(i, w)); for (auto& p : v) puo |= near(p.p[0]) < near(a.u[w].t); } if (puo) { Opt o; o.k = GMOVE; o.card = k; o.u = u; o.pend = rep; o.x = 1; o.tt = -1; o.x2 = 1; o.ai = 0; out.push_back(o); } return; } vector<uint64_t> seen;
      for (int g = 0; g < nu(i); g++) { const UnitInfo& q = fa(i).u[g]; if (!(q.give && (q.gsq & kk) && on(i, g) && !a.u[g].rout)) continue; int8_t path[4][3], np[4], who[4]; int m = gmoves(i, u, a.u[g].t, 1, path, np, who); if (!m) continue; uint64_t sig = 0; for (int z = 0; z < m; z++) sig = sig * 4099 + who[z] * 64 + path[z][np[z] - 1] + 1; if (std::find(seen.begin(), seen.end(), sig) != seen.end()) continue; seen.push_back(sig);
        Opt o; o.k = GMOVE; o.card = k; o.u = u; o.place = place; o.pend = rep; o.x = 1; o.tt = a.u[g].t; o.x2 = 1; o.ai = 0; out.push_back(o); } return; }
    int ad[8], n = adj(here, ad); for (int z = 0; z < n; z++) { int y = ad[z]; if (!a.mk[y] || !room(i, y) || near(y) >= bd) continue; Opt o; o.k = MOVE; o.card = k; o.u = u; o.place = place; o.pend = rep; o.x = 1; o.path[0] = y; o.np = 1; out.push_back(o); } }
  void cardOptions(int i, int k, bool rep, vector<Opt>& out, bool fc = false) const { const Card& c = cd(i, k); int u = c.u; const Side& a = s[i]; int spots[TN], n = 1; spots[0] = -1; int who[4] = {u, -1, -1, -1}, nw = 1;
    if (u >= 0) { int sl[4], ns = slotsOn(i, u, sl); if (!ns) n = entry(i, u, spots);
      else if (fa(i).u[u].slots < 2) { if (a.u[u].rout && (rep || !leader(i, u))) return; if (a.u[u].rout || (a.u[u].sup && !fc)) { Opt o; o.k = READYSELF; o.card = k; o.u = u; o.pend = rep; out.push_back(o); return; } }
      else { int ready = 0; for (int z = 0; z < ns; z++) { if (a.u[sl[z]].rout) return; ready += !a.u[sl[z]].sup; }      // several counters: a card acts with one of them, or stands one back up
        if (!fc) for (int z = 0; z < ns; z++) if (a.u[sl[z]].sup) { Opt o; o.k = READYSELF; o.card = k; o.u = sl[z]; o.pend = rep; out.push_back(o); }
        if (!fc && 2 * ready <= ns) return;      // the unit acts only while more than half of its counters on the board are ready
        nw = 0; for (int z = 0; z < ns; z++) if (fc || !a.u[sl[z]].sup) who[nw++] = sl[z]; } }
    struct Ghost { const Game& g; ~Ghost() { g.ghi = g.ght = -1; } } ghost{*this};
    for (int w = 0; w < nw; w++) for (int z = 0; z < n; z++) { u = who[w]; int here = u < 0 ? -1 : spots[z] >= 0 ? spots[z] : a.u[u].t; ghi = spots[z] >= 0 ? i : -1; ght = spots[z];
      if (u >= 0 && fa(i).u[u].syn == 1 && RULES.synapse && RULES.syn_inst != 3 && !(spots[z] >= 0 ? (a.surge || givesAt(i, key(i, u), here)) : inSyn(i, u))) { toSynapse(i, k, u, spots[z], here, rep, out); if (RULES.syn_inst) { vector<Opt> v; for (auto& ac : c.a) if (ac.k >= ATTACK && ac.k <= TILES && !combo(ac.k)) { Opt b; b.card = k; b.u = u; b.place = spots[z]; b.pend = rep; act(i, c, ac, b, here, rep, v); }
          for (auto& o : v) { int tt = o.tu >= 0 ? s[1 - i].u[o.tu].t : o.tt; if (RULES.syn_inst == 2 || (tt == here && (o.ct < 0 || o.ct == here))) out.push_back(o); } } continue; }
      for (size_t q = 0; q < c.a.size(); q++) { Opt b; b.card = k; b.u = u; b.place = spots[z]; b.pend = rep; b.ai = q;
        act(i, c, c.a[q], b, here, rep, out); int up = rep ? -1 : upIdx(i, k, q); if (up >= 0) { b.up = true; b.ru = up; b.extra = c.up[up].extra; act(i, c, c.up[up].a, b, here, rep, out); }
        if (!rep && s[i].f == CHA && (up = upIdx(i, k, -1)) >= 0 && (c.a[q].k == PACT || UMANO || pactReady(i, k))) { b.up = true; b.ru = up; b.extra = c.up[up].extra; act(i, c, c.a[q], b, here, rep, out); } } } }
  void foes(int i, uint32_t& m) const { m = 0; for (int u = 0; u < nu(1 - i); u++) if (targetable(1 - i, u)) m |= 1u << s[1 - i].u[u].t; }
  // the Aeldari go through Portals with Move and Stalk, one unit each turn; a recruit that entered by a Portal is that unit
  bool web(int i, const Opt& b) const { const Side& a = s[i]; return a.f == AEL && a.portals && !a.gate && !(b.place >= 0 && gateAt(i, b.place) && !home(i, b.place)); }
  void combat(int i, const Act& a, Opt b, int here, vector<Opt>& out) const { int j = 1 - i; b.k = a.k; b.x = a.x; b.lo = a.lo; b.hi = a.hi;      // a printed combat action from tile `here`
    if (onTile(a.k)) { uint32_t m; foes(i, m); if (opens(a.k, a.hi)) m |= s[j].portals; for (int t = 0; t < N(); t++) if (((m >> t) & 1)) { int d = b.src == -2 ? nearest(i, t) : dist(here, t); if (b.src == -2 && d < 0) continue; if (b.src != -2 && (d < a.lo || d > a.hi)) continue;
          Opt o = b; o.tt = t; if (b.src == -2) o.src = nearestTile(i, t); out.push_back(o); } return; }
    if (charges(a.k)) { int c[8], n = adj(here, c); c[n++] = here; for (int z = 0; z < n; z++) if (c[z] == here || (s[i].mk[c[z]] && room(i, c[z]))) for (int e = 0; e < nu(j); e++) if (targetable(j, e) && s[j].u[e].t == c[z]) { Opt o = b; o.tu = e; o.ct = c[z]; out.push_back(o); } if (s[j].portals) for (int z = 0; z < n; z++) if ((c[z] == here || (s[i].mk[c[z]] && room(i, c[z]))) && gateAt(j, c[z])) { Opt o = b; o.port = true; o.tt = o.ct = c[z]; out.push_back(o); } return; }
    for (int e = 0; e < nu(j); e++) if (targetable(j, e)) { int d = dist(here, s[j].u[e].t); if ((d && stealthy(j, e)) || ((d < a.lo || d > a.hi) && !(RULES.marker_range && marked(i, a.k, e))) || (a.k == SUPPRESS && immune(j, e))) continue; Opt o = b; o.tu = e; out.push_back(o); }
    if (s[j].portals && opens(a.k, a.hi)) for (int t = 0; t < N(); t++) if (gateAt(j, t) && dist(here, t) >= a.lo && dist(here, t) <= a.hi) { Opt o = b; o.port = true; o.tt = t; out.push_back(o); } }
  int nearestTile(int i, int t) const { int b = -1, bd = 99; for (int u = 0; u < nu(i); u++) if (on(i, u) && !s[i].u[u].rout) { int d = dist(s[i].u[u].t, t); if (d < bd) bd = d, b = s[i].u[u].t; } return b; }
  int nearest(int i, int t) const { int b = nearestTile(i, t); return b < 0 ? -1 : dist(b, t); }
  // Force: a unit that cannot be suppressed cannot act with it; Guardsmen outside Vox get no Force from a Commissar
  bool fromCommissar(int i, int k) const { int u = k >= 0 ? cd(i, k).u : -1; return u >= 0 && fa(i).u[u].comm; }
  bool forceable(int i, int u, bool vox) const { return on(i, u) && !s[i].u[u].rout && !nosup(i, u) && !(vox && fa(i).u[u].vox && !inVox(i, u)); }
  bool canForce(int i, int k, bool vox) const { int l = cd(i, k).u; if (l < 0) return true; for (int z = 0; z < fa(i).u[l].slots; z++) if (forceable(i, l + z, vox)) return true; return false; }
  void combos(int i, int x, int sq, int type, Opt b, vector<Opt>& out) const { const Side& a = s[i]; int c[K], n = 0; bool vox = fromCommissar(i, b.card); for (int q = 0; q < nk(i); q++) if (a.play[q] && cd(i, q).cat != FOGCAT && cd(i, q).cat != LOWM && (!sq || (cd(i, q).sq & sq)) && (type != P_FORCE || canForce(i, q, vox))) c[n++] = q;
    b.k = type == P_FORCE ? FORCE : INSPIRE; b.x = x; if (!n) return;
    if (x == 1 || (n == 1 && a.play[c[0]] < 2)) { for (int q = 0; q < n; q++) { Opt o = b; o.tu = c[q]; o.tt = -1; out.push_back(o); } return; }
    for (int q = 0; q < n; q++) for (int r = q; r < n; r++) { if (r == q && a.play[c[q]] < 2) continue; Opt o = b; o.tu = c[q]; o.tt = c[r]; out.push_back(o); if ((b.extra == 8 || UMANO) && q != r) { std::swap(o.tu, o.tt); out.push_back(o); } }
    if (type == P_FORCE || UMANO) for (int q = 0; q < n; q++) { Opt o = b; o.tu = c[q]; o.tt = -1; out.push_back(o); } }
  void guides(int i, int x, int sq, Opt b, vector<Opt>& out) const { b.k = GUIDE; for (int u = 0; u < nu(i); u++) { const Unit& q = s[i].u[u]; if (q.t < 0 || q.sup || q.rout || !fitsSq(i, u, sq)) continue; if (UMANO) { vector<Via> v; vie(i, q.t, x, false, v, false, flies(i, u)); for (auto& z : v) { Opt o = b; o.tu = u; setVia(o, z); out.push_back(o); } continue; } Path p[TN]; paths(i, q.t, x, false, p, false, flies(i, u));
      for (int t = 0; t < N(); t++) if (p[t].n) { Opt o = b; o.tu = u; setPath(o, p[t]); out.push_back(o); } } }
  void teleports(int i, int u, int here, Opt b, vector<Opt>& out) const { b.k = TELEPORT; b.tu = u; for (int t = 0; t < N(); t++) if (t != here && s[i].mk[t] && !pts(t) && room(i, t)) { Opt o = b; o.tt = t; out.push_back(o); } }
  // Ready X stands up to X suppressed counters back up; Guardsmen outside Vox get none from a Commissar
  void readies(int i, int sq, Opt b, vector<Opt>& out, int x = 1, bool vox = false) const { b.k = READY; int c[UN], n = 0; for (int u = 0; u < nu(i); u++) if (on(i, u) && s[i].u[u].sup && fitsSq(i, u, sq) && !(vox && fa(i).u[u].vox && !inVox(i, u))) c[n++] = u;
    if (x <= 1) { for (int z = 0; z < n; z++) { Opt o = b; o.tu = c[z]; out.push_back(o); } return; }
    if (n <= x) { if (n) { Opt o = b; o.tu = c[0]; for (int z = 0; z < n; z++) o.mask |= 1 << c[z]; out.push_back(o); } return; }
    for (int z = 0; z < n; z++) for (int w = z + 1; w < n; w++) { Opt o = b; o.tu = c[z]; o.mask = 1 << c[z] | 1 << c[w]; out.push_back(o); } }
  // Group Move X toward a tile: every counter of the unit that is not suppressed moves up to X tiles, as with Move, to the tile closest to it. The simulated player moves them all the same way
  int gmoves(int i, int u, int T, int x, int8_t (*path)[3], int8_t* np, int8_t* who) const { const Side& a = s[i]; const UnitInfo& q = fa(i).u[u]; int n = 0, extra[TN] = {0};
    for (int z = 0; z < q.slots; z++) { int w = q.grp + z; if (!on(i, w) || a.u[w].sup || a.u[w].rout) continue; Path p[TN]; paths(i, a.u[w].t, x, false, p, false, flies(i, w)); int b = -1; for (int t = 0; t < N(); t++) if (p[t].n && crowd(i, t) + extra[t] < RULES.tile_limit && dist(t, T) < dist(a.u[w].t, T) && (b < 0 || dist(t, T) < dist(b, T))) b = t; if (b < 0) continue; extra[b]++; who[n] = w; np[n] = p[b].n; memcpy(path[n], p[b].p, 3); n++; } return n; }
  // Order X (the author, 30 December): only Guardsmen take it, within 1 tile of the counter that orders; the Lord Commander's (src -9) reaches all of them. X actions, one for each counter (DEFAULT), printed on a card in the hand; standing a counter back up is one of them
  static bool orderable(int k) { return k == MOVE || k == STALK || k == SCOUT || k == TELEPORT || k == JUMP || k == LEAD || k == GUIDE || k == GMOVE || (k >= ATTACK && k <= TILES && !combo(k)); }
  void orders(int i, int src, int sq, uint16_t done, vector<Opt>& out, int except, int rc) const { const Side& a = s[i];
    for (int l = 0; l < nu(i); l++) { const UnitInfo& q = fa(i).u[l]; if (!q.vox || q.grp != l || !(q.sq & sq)) continue; int sl[4], ns = slotsOn(i, l, sl), ready = 0; if (!ns || routedOf(i, l) >= 0) continue; for (int z = 0; z < ns; z++) ready += !a.u[sl[z]].sup;
      for (int z = 0; z < ns; z++) { int w = sl[z]; const Unit& x = a.u[w]; if (src != -9 && dist(x.t, src) > 1) continue; if (x.sup) { Opt b; b.k = READYSELF; b.card = rc; b.u = w; b.pend = true; out.push_back(b); continue; } if (2 * ready <= ns || ((done >> w) & 1)) continue;
        for (int k = 0; k < nk(i); k++) if (cd(i, k).u == l && a.hand[k] - (k == except) > 0) { const Card& c = cd(i, k); for (auto& ac : c.a) if (orderable(ac.k)) { Opt b; b.card = k; b.u = w; b.pend = true; b.ai = &ac - &c.a[0]; act(i, c, ac, b, x.t, true, out); } } } } }
  void recruit(int kind, int x, int sq, Opt b, vector<Opt>& out) const { b.k = kind; b.x = x; b.sq = sq; out.push_back(b); }
  void waaaghs(int i, int uses, Opt b, vector<Opt>& out) const { const Side& a = s[i]; int r = a.res; bool w = weirdOn(i) || (b.place >= 0 && b.u == weird(i)); b.rem = uses - 1; auto C = [&](int c) { Opt o = b; o.cost = c; return o; };
    if (r >= 1) readies(i, 0, C(1), out, 1, false);
    if (r >= 2) { Opt o = C(2); o.k = PLUS1; out.push_back(o); o.k = COMMAND; o.x = 1; out.push_back(o); }
    if (r >= 3) { guides(i, 2, 0, C(3), out); if (w) for (int u = 0; u < nu(i); u++) if (on(i, u) && !a.u[u].sup) teleports(i, u, a.u[u].t, C(3), out); }
    if (r >= 4) charge2(i, -1, C(4), true, out);
    if (r >= 6 && w) recruit(SUPPORT, 2, 0, C(6), out);
    if (r >= 8 && w) { Opt o = C(8); o.src = -3; uint32_t m; foes(i, m); for (int t = 0; t < N(); t++) if ((m >> t) & 1) { Opt q = o; q.k = BOMB; q.x = 4; q.tt = t; q.src = t; q.u = -1; if (b.place < 0) q.u = -1; else q.u = b.u; out.push_back(q); } } }
  void charge2(int i, int notu, Opt b, bool first, vector<Opt>& out) const { int bu = b.u, bp = b.place; for (int u = 0; u < nu(i); u++) { const Unit& q = s[i].u[u]; bool ent = u == bu && bp >= 0; int here = ent ? bp : q.t; if (here < 0 || q.sup || q.rout || u == notu) continue;
      if (bp >= 0 && !ent) continue;        // a Warboss that enters with WAAAGH! charges first itself: keeps the option simple
      Opt o = b; o.u = u; o.x2 = first; o.src = -1; combat(i, {CHARGE, 2, 0, 0}, o, here, out); } }
  // can Control take the tile (or, on the beacon, add a star)? entra: the unit enters the board in this tile and is not there yet
  bool prende(int i, int u, int here, bool entra) const { const Side& me_ = s[i]; const Side& e = s[1 - i]; if (RULES.control_scouted && !me_.mk[here]) return false; if (RULES.vox_ctl && u >= 0 && fa(i).u[u].vox && !(entra ? givesAt(i, fa(i).u[u].sq, here) : inVox(i, u))) return false; if (me_.mk[here] == 2 && !(here == SC[sc].beacon && i == 0)) return false; bool no = SC[sc].kind == 3 && i == 1 && e.mk[here] == 2 && pts(here);
    if (SC[sc].v3 && pts(here)) { if (SC[sc].lock && e.mk[here] == 2) return false; if (SC[sc].kind == 7 && i == 1 && e.mk[here] != 2) return false; if (SC[sc].kind == 6 && i == 0 && e.mk[here] == 2 && unitsAt(0, here) + (RULES.libro && entra) > unitsAt(1, here)) return true; }
    if (RULES.control_blocked && e.mk[here] == 2) for (int w = 0; w < nu(1 - i); w++) no |= e.u[w].t == here && !e.u[w].rout; return !no; }
  void act(int i, const Card& c, const Act& a, Opt b, int here, bool rep, vector<Opt>& out) const { const Side& me_ = s[i]; const Side& e = s[1 - i]; b.x = a.x; b.lo = a.lo; b.hi = a.hi; b.sq = a.sq; Path p[TN];
    switch (a.k) {
      case MOVE: case STALK: case CUT: b.k = a.k; if (UMANO) { const bool gr = fa(i).two && a.k == MOVE && b.u >= 0 && b.place < 0 && fa(i).u[b.u].slots > 1; int pronte = 0, prima = -1; if (gr) for (int z = 0; z < fa(i).u[b.u].slots; z++) { const int w = G(i, b.u) + z; if (on(i, w) && !me_.u[w].sup && !me_.u[w].rout) { pronte++; if (prima < 0) prima = w; } } if (pronte > 1) { if (prima == b.u) { Opt o = b; o.k = GMOVE; o.tt = -1; o.x2 = 0; out.push_back(o); } break; } vector<Via> v; vie(i, here, a.x, a.k == STALK, v, a.k != CUT && web(i, b), flies(i, b.u), false, a.k == CUT); for (auto& q : v) { Opt o = b; setVia(o, q); out.push_back(o); } break; } paths(i, here, a.x, a.k == STALK, p, (RULES.portal_move && a.k == MOVE) || (a.k != CUT && web(i, b)), flies(i, b.u)); for (int t = 0; t < N(); t++) if (p[t].n) { Opt o = b; setPath(o, p[t]); out.push_back(o); } if (RULES.all_gm && a.k == MOVE && b.u >= 0 && b.place < 0 && fa(i).two && fa(i).u[b.u].slots > 1 && counters(i, G(i, b.u)) > 1) { int f = -1; for (int z = 0; z < fa(i).u[b.u].slots && f < 0; z++) { int w = G(i, b.u) + z; if (on(i, w) && !me_.u[w].sup && !me_.u[w].rout) f = w; } if (f == b.u) act(i, c, Act{GMOVE, a.x}, b, here, rep, out); } break;
      case SCOUT: case EXPLORE: { b.k = a.k; struct Sp { int8_t p[3]; int8_t n; uint32_t fresh; uint64_t h; int bad; }; vector<Sp> found; vector<Sp> st{{{-1,-1,-1}, 0, 0, 0, 0}};      // Explore X: a Recon, then Scout X (DEFAULT: with no Fog of War in hand it is only the Scout)
        while (!st.empty()) { Sp q = st.back(); st.pop_back(); int x = q.n ? q.p[q.n - 1] : here; if (q.n && (x != here || q.fresh)) { bool dup = false; for (auto& f : found) if (!TUTTE && f.p[f.n - 1] == x && f.fresh == q.fresh && f.h == q.h) { dup = true; if (q.n < f.n) f = q; } if (!dup) found.push_back(q); }
          if (q.n < a.x) { const bool fl = flies(i, b.u); const Scen& qs = SC[sc]; int n = fl ? qs.naf[x] : qs.na[x]; for (int z = 0; z < n; z++) { int y = fl ? qs.adf[x][z] : qs.ad[x][z]; bool seen = y == here; for (int w = 0; w < q.n; w++) seen |= q.p[w] == y; if (seen && !UMANO) continue; Sp r = q; r.p[r.n++] = y; if (UMANO) if (const uint64_t h = rischio(i, x, y, 0, r.bad, false)) r.h = r.h * 1000003 + h; if (!me_.mk[y] && !((qs.xx >> y) & 1)) r.fresh |= 1u << y; st.push_back(r); } } }
        for (auto& f : found) { if (((SC[sc].xx >> f.p[f.n - 1]) & 1) || (f.p[f.n - 1] != (b.place < 0 ? here : -1) && !room(i, f.p[f.n - 1]))) continue; Opt o = b; memcpy(o.path, f.p, 3); o.np = f.n; o.ris = f.bad; out.push_back(o); } break; }
      case TELEPORT: b.tu = b.u; teleports(i, b.u, here, b, out); break;
      case JUMP: { b.k = JUMP; if (UMANO) { uint32_t m; foes(i, m); vector<Via> v; vie(i, here, a.x, true, v, false, true, true); for (auto& q : v) { Opt o = b; setVia(o, q); o.tt = q.p[q.n - 1]; out.push_back(o); } if ((m >> here) & 1) { Opt o = b; o.tt = here; out.push_back(o); } break; } paths(i, here, a.x, true, p, false, true); uint32_t m; foes(i, m); for (int t = 0; t < N(); t++) if (p[t].n || (t == here && ((m >> t) & 1))) { Opt o = b; if (t != here) setPath(o, p[t]); o.tt = t; out.push_back(o); } break; }
      case LEAD: { b.k = LEAD; uint16_t crew = 0; bool own = me_.f == TYR && c.cat == SERGEANT;      // the Tyranid sergeants take only the swarm of their own squad
        for (int u = 0; u < nu(i); u++) if (u != b.u && me_.u[u].t == here && !me_.u[u].rout && !me_.u[u].sup && (!own || (!fa(i).u[u].dk && (fa(i).u[u].sq & c.sq)))) crew |= 1 << u; if (UMANO) { vector<Via> v; vie(i, here, a.x, false, v, web(i, b)); for (auto& q : v) { Opt o = b; setVia(o, q); o.mask = crew; o.x2 = std::max(0, RULES.tile_limit - 1 - crowd(i, q.p[q.n - 1])); out.push_back(o); } break; }
        vector<uint16_t> g{0}; if (crew) g.push_back(crew);
        for (int u = 0; u < nu(i); u++) if ((crew >> u) & 1) { uint16_t one = 1 << u; if (one != crew) { g.push_back(one); g.push_back(crew & ~one); } } std::sort(g.begin(), g.end()); g.erase(std::unique(g.begin(), g.end()), g.end());
        paths(i, here, a.x, false, p, web(i, b)); for (int t = 0; t < N(); t++) if (p[t].n) for (auto m : g) { if (!room(i, t, 1 + __builtin_popcount(m))) continue; Opt o = b; setPath(o, p[t]); o.mask = m; out.push_back(o); } break; }      // the tile where it stops has room for the whole group
      case GUIDE: guides(i, a.x, a.sq, b, out); break;
      case ASSAULT: case BACKSTEP: { const Act* mv = nullptr; for (auto& q : c.a) if (q.k == MOVE || q.k == SCOUT || q.k == STALK) { mv = &q; break; } const Act one{MOVE, 1}; const bool num = a.k == BACKSTEP && a.x > 0; if (num) mv = &one; if (!mv) break;      // Backstep X of the Vindicare Assassin: Move 1, then Attack X with the range beside it
        paths(i, here, mv->x, mv->k == STALK, p, web(i, b), flies(i, b.u)); p[here] = Path(); vector<Via> vv; if (UMANO) vie(i, here, mv->x, mv->k == STALK, vv, web(i, b), flies(i, b.u)); vector<Act> list; if (num) list.push_back({ATTACK, a.x, a.lo, a.hi}); else list = c.a;
        for (auto& q : list) if (a.k == BACKSTEP ? q.k == ATTACK : q.k >= ATTACK && q.k <= SUPPRESS && !charges(q.k) && !onTile(q.k)) for (int t = 0; t < N(); t++) if (t == here || p[t].n) { vector<Opt> v; Opt o = b; o.src = -1; combat(i, q, o, t, v);
              for (auto& z : v) { int et = z.port ? z.tt : e.u[z.tu].t; if (a.k == ASSAULT ? dist(t, et) > dist(here, et) : dist(t, et) < dist(here, et)) continue; z.k2 = z.k; z.x2 = z.x; z.k = a.k; if (UMANO && t != here) { for (auto& w : vv) if (w.p[w.n - 1] == t) { Opt o2 = z; setVia(o2, w); out.push_back(o2); } continue; } if (t != here) setPath(z, p[t]); out.push_back(z); } } break; }
      case REPO: { int mv = 0; bool tp = false, stk = false; for (auto& q : c.a) { if (q.k == MOVE) mv = q.x; if (q.k == STALK) mv = q.x, stk = true; tp |= q.k == TELEPORT; } for (auto& q : c.a) if (q.k >= ATTACK && q.k <= SUPPRESS) { vector<Opt> v; combat(i, q, b, here, v);
            for (auto& z : v) { int from = z.ct >= 0 ? z.ct : here; z.k2 = z.k; z.x2 = z.x; z.k = REPO; out.push_back(z); if (UMANO) continue; if (tp) { for (int t = 0; t < N(); t++) if (t != from && me_.mk[t] && !pts(t) && room(i, t)) { Opt o = z; o.path[0] = t; o.np = 1; out.push_back(o); } continue; } paths(i, from, mv, stk, p, me_.f != AEL || web(i, b), flies(i, b.u)); for (int t = 0; t < N(); t++) if (p[t].n) { Opt o = z; setPath(o, p[t]); out.push_back(o); } } } break; }
      case BOLSTER: case SUPPORT: recruit(a.k, a.x, a.sq & 7, b, out); break;
      case MARKL: { b.k = MARKL; int c[UN], n = 0; for (int u = 0; u < nu(1 - i); u++) if (targetable(1 - i, u) && me_.mk[e.u[u].t] && !e.u[u].ml) c[n++] = u; if (a.x == 1 || n == 1 || UMANO) { for (int z = 0; z < n; z++) { Opt o = b; o.tu = c[z]; out.push_back(o); } } if (a.x > 1 && n > 1) for (int z = 0; z < n; z++) for (int w = z + 1; w < n; w++) { Opt o = b; o.tu = c[z]; o.tt = c[w]; out.push_back(o); } break; }
      case PACT: { if (me_.pact) break; int f = std::min(5, me_.res + 1 + (b.extra >= 5)), m = marksFor(f); b.k = PACT; b.x = m; size_t n0 = out.size(); if (m) for (int u = 0; u < nu(i); u++) if ((ascends(i, u) || (u == b.u && b.place >= 0 && ui(i, u).st == me_.stage)) && me_.u[u].marks < needs(i, u) + 1) { Opt o = b; o.tu = u; out.push_back(o); } if (out.size() == n0 && RULES.pact_draw) { Opt o = b; o.x = 0; o.tu = -1; out.push_back(o); } break; }      // no Mark to place: it still draws
      case COMMAND: case PAIN2: b.k = a.k; if (a.k == COMMAND && RULES.cmd_chain && fa(i).two && c.cat == GENERAL) b.x = std::min<int>(b.x, RULES.cmd_chain - 1 + ups(i)); if (a.k == COMMAND && (b.x <= 0 || (UMANO && !pescabili(i, 0)))) break; out.push_back(b); break;      // a person is not offered a draw with nothing left to draw
      case INSPIRE: if (!rep) combos(i, a.x, a.sq, P_INSP, b, out); break;                 // a repeated card does not Inspire again (Matteo, 25 December)
      case FORCE: if (!rep) combos(i, a.x, a.sq, P_FORCE, b, out); break;
      case READY: readies(i, a.sq, b, out, a.x, fromCommissar(i, b.card)); break;
      case CONTROL: { const bool mio = prende(i, b.u, here, b.place >= 0); if (mio || (RULES.libro && me_.mk[here] && gateAt(1 - i, here))) { b.k = CONTROL; out.push_back(b); } break; }      // an enemy Portal on the tile is closed in any case
      case CONCEAL: if (e.supply[fog(1 - i)]) { b.k = CONCEAL; out.push_back(b); } break;
      case RECON: if (me_.hand[fog(i)]) { b.k = RECON; out.push_back(b); } break;
      case PRECON: if (me_.hand[fog(i)]) { b.k = PRECON; for (int u = 0; u < nu(1 - i); u++) if (targetable(1 - i, u)) { Opt o = b; o.tu = u; out.push_back(o); } } break;
      case OATH: b.k = OATH; for (int u = 0; u < nu(1 - i); u++) if (targetable(1 - i, u) && (u != me_.oath || b.extra == 2 || me_.oathb < 1)) { Opt o = b; o.tu = u; out.push_back(o); } break;
      case SMOKE: if (me_.u[G(i, b.u)].smoke < 2 && !((me_.smoke >> here) & 1)) { b.k = SMOKE; out.push_back(b); } break;
      case OVERWATCH: b.k = OVERWATCH; for (int t = 0; t < N(); t++) { bool nr = false; for (int u = 0; u < nu(1 - i); u++) nr |= targetable(1 - i, u) && dist(e.u[u].t, t) <= 2; if (UMANO) nr = !((SC[sc].xx >> t) & 1); if (nr && me_.u[b.u].watch != t) { Opt o = b; o.tt = t; out.push_back(o); } } break;
      case MINE: { int left = 4 - (c.sq == A_ ? me_.mines : me_.mines2); if (left <= 0) break; int ad[8], n = adj(here, ad), fr[8], m = 0; for (int z = 0; z < n; z++) { if (!((mines[i] >> SC[sc].ed[here][ad[z]]) & 1)) fr[m++] = ad[z]; }
        b.k = MINE; for (int z = 0; z < m; z++) for (int w = z; w < m; w++) { if (UMANO ? w != z && left == 1 : (w == z) != (m == 1 || left == 1)) continue; Opt o = b; o.tt = fr[z]; o.ct = w == z ? -1 : fr[w]; out.push_back(o); } break; }
      case FORESEE: b.k = FORESEE; out.push_back(b); break;
      case PORTAL: { b.k = PORTAL; int n = __builtin_popcount(me_.portals); if (UMANO && me_.f == DRU) for (int t = 0; t < N(); t++) if ((me_.portals >> t) & 1) { bool ok = b.u >= 0 && t == here; if (b.u < 0) for (int u = 0; u < nu(i); u++) ok |= me_.u[u].t == t && ui(i, u).control && !me_.u[u].rout; if (ok) { Opt o = b; o.x = 1; o.ct = t; out.push_back(o); } }      // a person may close his own
        for (int t = 0; t < N(); t++) { if (b.u >= 0 ? t != here : false) continue; if (b.u < 0) { bool ok = false; for (int u = 0; u < nu(i); u++) ok |= me_.u[u].t == t && ui(i, u).control; if (!ok) continue; }
          if (((me_.portals >> t) & 1) || (me_.f == AEL && pts(t))) continue;                                 // closing one's own Portal is never useful to the players
          if (n < pmax(i)) { Opt o = b; o.tt = t; out.push_back(o); } if (n >= pmax(i) || (UMANO && me_.f == AEL)) for (int q = 0; q < N(); q++) if ((me_.portals >> q) & 1) { Opt o = b; o.tt = t; o.ct = q; out.push_back(o); } } break; }
      case DESPOIL: { bool no = !e.mk[here] || (RULES.libro && e.mk[here] == 2 && pts(here) && (SC[sc].lock || (SC[sc].v3 && SC[sc].kind == 3 && i == 1))); for (int u = 0; u < nu(1 - i); u++) no |= e.u[u].t == here && !e.u[u].rout; if (!no) { b.k = DESPOIL; out.push_back(b); } break; }
      case JUICE: b.k = JUICE; for (int u = 0; u < nu(i); u++) if (on(i, u) && !me_.u[u].juice) { Opt o = b; o.tu = u; out.push_back(o); } break;
      case WAAAGH: waaaghs(i, a.x, b, out); break;
      case TORMENT: { int r = me_.res; b.tor = true; if (RULES.save6 && lostControl(i) >= RULES.save6) { if (r >= RULES.reb_at) { Opt o = b; o.cost = RULES.reb_at; o.k = REBIRTH; o.x = 2; out.push_back(o); } break; } auto L = [&](int c) { Opt o = b; o.cost = c; return o; };
        if (r >= 1) { Opt o = L(1); o.k = PLUS1; out.push_back(o); o.k = COMMAND; o.x = 1; out.push_back(o); }
        if (r >= 2) { Opt o = L(2); if (b.u < 0) o.src = -2; combat(i, {AREAS, 3}, o, here, out); }       // DEFAULT: a sergeant has no tile, so Distance counts from the nearest own unit
        if (r >= 9 - RULES.reb_at && !rep) combos(i, 2, 0, P_INSP, L(9 - RULES.reb_at), out);
        if (r >= 4) recruit(SUPPORT, 1, 0, L(4), out);
        if (r >= 5) { uint32_t m; foes(i, m); for (int t = 0; t < N(); t++) if ((m >> t) & 1) { Opt o = L(5); o.k = BOMB; o.x = 4; o.tt = t; o.src = t; out.push_back(o); } }
        if (r >= RULES.reb_at && canRebirth(i)) { Opt o = L(RULES.reb_at); o.k = REBIRTH; o.x = 2; out.push_back(o); } break; }
      case RELAY: case SURGE: b.k = a.k; if (UMANO && a.k == RELAY && !pescabili(i, 1)) break; out.push_back(b); break;
      case SHADOW: if (init == i || UMANO) { b.k = SHADOW; out.push_back(b); } break;                    // useful only before the enemy's turn
      case TRENCH: { int n = 0; for (int u = 0; u < nu(i); u++) n += me_.u[u].trench; if (b.u >= 0 && n < 6 && !(b.place < 0 && me_.u[b.u].trench)) { b.k = TRENCH; out.push_back(b); } break; }      // 6 tokens in the box
      case GMOVE: { if (b.u < 0) break; if (b.place >= 0) { paths(i, here, a.x, false, p); for (int t = 0; t < N(); t++) if (p[t].n) { Opt o = b; o.k = MOVE; setPath(o, p[t]); out.push_back(o); } break; }      // entering: its only counter
        b.k = GMOVE; vector<uint64_t> seen; for (int T = 0; T < N(); T++) { int8_t path[4][3], np[4], who[4]; int n = gmoves(i, b.u, T, a.x, path, np, who); if (!n) continue; uint64_t sig = 0; for (int z = 0; z < n; z++) sig = sig * 4099 + who[z] * 64 + path[z][np[z] - 1] + 1; if (std::find(seen.begin(), seen.end(), sig) != seen.end()) continue; seen.push_back(sig); Opt o = b; o.tt = T; out.push_back(o); } break; }
      // Spawn X: up to X counters of the brood, each in a tile with one of its counters, then Support 1 for a Swarm card of that squad
      case SPAWN: { b.k = SPAWN; b.sq |= TROOP_; b.tt = b.ct = -1; b.x2 = RULES.spawn_disc == 1 || (RULES.spawn_disc == 2 && c.cat != SERGEANT); int l = brood(i, a.sq), tl[4], nt = 0, have = 0; if (l >= 0) { for (int z = 0; z < fa(i).u[l].slots; z++) { int w = l + z, t = on(i, w) ? me_.u[w].t : (b.place >= 0 && w == b.u) ? here : -1; if (t < 0) continue; have++; bool dup = false; for (int y = 0; y < nt; y++) dup |= tl[y] == t; if (!dup) tl[nt++] = t; } }
        int x = l < 0 ? 0 : std::min<int>(a.x, fa(i).u[l].slots - have); size_t n0 = out.size(); auto cap = [&](int t, int n) { return room(i, t, n + (b.place >= 0 && t == here)); };
        if (x >= 1 && have) for (int y = 0; y < nt; y++) { if (x >= 2) for (int w = y; w < nt; w++) if (w == y ? cap(tl[y], 2) : cap(tl[y], 1) && cap(tl[w], 1)) { Opt o = b; o.tt = tl[y]; o.ct = tl[w]; out.push_back(o); } }
        if (x >= 1 && have && out.size() == n0) for (int y = 0; y < nt; y++) if (cap(tl[y], 1)) { Opt o = b; o.tt = tl[y]; out.push_back(o); }
        if (out.size() == n0) out.push_back(b); break; }
      // Muster X: the second Guardsmen counter of the squad, in the Commissar's tile or in the tile of the first counter if that one is in Vox; then Bolster X for the squad. DEFAULT: nothing is placed while the first counter is off the board, routed or outside Vox
      case MUSTER: { b.k = MUSTER; b.tt = -1; int l = brood(i, a.sq), sl[4], ns = l >= 0 && b.u >= 0 ? slotsOn(i, l, sl) : 0; bool put = false;
        if (ns == 1 && !me_.u[sl[0]].rout && (!RULES.vox || dist(here, me_.u[sl[0]].t) <= 1)) for (int t : {here, (int)me_.u[sl[0]].t}) if (room(i, t, 1 + (b.place >= 0 && t == here)) && !(put && t == here)) { Opt o = b; o.tt = t; out.push_back(o); put = true; }
        if (!put) { if (ns ? me_.u[sl[0]].rout : l >= 0) b.ct = 1; out.push_back(b); } break; }      // ct 1: the first counter is routed or off the board, so the cards go to the hand
      case ORDER: { b.k = ORDER; b.src = b.u >= 0 ? here : -9; if (b.u < 0) b.sq = A_ | B_; vector<Opt> v; orders(i, b.src, b.sq, 0, v, b.card, b.card); if (!v.empty()) out.push_back(b); break; }
      default: combat(i, a, b, here, out); } }
  // Synaptic Surge: each sergeant and each swarm counter of its squad in its tile moves 1 on its own, or stays; a suppressed one stands back up instead (the author, 30 December)
  void surgeMoves(int i, int g, Opt b, vector<Opt>& out) const { const Side& a = s[i]; if (!on(i, g) || a.u[g].rout || a.u[g].sup) return; b.k = MOVE; b.u = g; b.x = 1; int ad[8], n = adj(a.u[g].t, ad); for (int z = 0; z < n; z++) if (a.mk[ad[z]] && room(i, ad[z])) { b.path[0] = ad[z]; b.np = 1; out.push_back(b); } }
  int lostControl(int i) const { int n = 0; for (int k = 0; k < nk(i); k++) if (cd(i, k).u >= 0 && ui(i, cd(i, k).u).control) n += s[i].gone[k]; return n; }
  bool canRebirth(int i) const { for (int k = 0; k < nk(i); k++) if (recruitable(i, k, REBIRTH, 0)) return true; return false; }
  // the movement of a Reposition, once the attack is over: the movement action printed on the card. For the Drukhari, and only here, tiles with a Portal count as adjacent
  void dopoRepo(int i, int k, int u, vector<Opt>& out) const { const Side& a = s[i]; if (!on(i, u) || a.u[u].sup || a.u[u].rout) return; const int from = a.u[u].t; int mv = 0; bool tp = false, stk = false; for (auto& q : cd(i, k).a) { if (q.k == MOVE) mv = q.x; if (q.k == STALK) mv = q.x, stk = true; tp |= q.k == TELEPORT; }
    Opt b; b.card = k; b.u = u; b.pend = true; if (tp) { b.k = TELEPORT; b.tu = u; for (int t = 0; t < N(); t++) if (t != from && a.mk[t] && !pts(t) && room(i, t)) { Opt o = b; o.tt = t; out.push_back(o); } return; }
    b.k = stk ? STALK : MOVE; b.x = mv; const bool rete = a.f != AEL || web(i, b); if (UMANO) { vector<Via> v; vie(i, from, mv, stk, v, rete, flies(i, u)); for (auto& w : v) { Opt o = b; setVia(o, w); out.push_back(o); } return; } Path p[TN]; paths(i, from, mv, stk, p, rete, flies(i, u)); for (int t = 0; t < N(); t++) if (p[t].n) { Opt o = b; setPath(o, p[t]); out.push_back(o); } }
  void pendOptions(int i, vector<Opt>& out) const { const Pend& p = s[i].p[s[i].np - 1]; Opt k; k.k = SKIP; k.card = p.card; k.pend = true; out.push_back(k); Opt b; b.card = p.card; b.pend = true;
    if (p.type == P_FORE) { size_t z0 = out.size(); for (int c = 0; c < nk(i) - 1; c++) if (s[i].hand[c]) { Opt o = b; o.k = PUTBACK; o.x = c; out.push_back(o); } if (out.size() == z0) for (int c = 0; c < nk(i); c++) if (s[i].hand[c]) { Opt o = b; o.k = PUTBACK; o.x = c; out.push_back(o); } if (out.size() > z0) out.erase(out.begin()); return; }
    if (p.type == P_PORTAL) { size_t z0 = out.size(); act(i, cd(i, p.card), {PORTAL}, b, -1, false, out); out.erase(std::remove_if(out.begin() + z0, out.end(), [&](const Opt& o) { return o.tt == p.x || o.ct == p.x; }), out.end()); return; }
    if (p.type == P_ORDER) { orders(i, s[i].ordt, s[i].ordq, UMANO ? 0 : s[i].ordm, out, -1, p.card); return; }      // the manual: X actions in all, one counter may take them all
    if (p.type == P_SURGE) { surgeMoves(i, p.x, b, out); return; }
    if (p.type == P_REPO) { dopoRepo(i, p.card, p.x & 31, out); return; }
    if (p.type <= P_FORCE) { size_t z0 = out.size(); cardOptions(i, p.card, true, out, p.type == P_FORCE); if (p.type == P_FORCE) out.erase(std::remove_if(out.begin() + z0, out.end(), [&](const Opt& o) { return o.u >= 0 && (o.k == READYSELF || !forceable(i, o.u, p.x)); }), out.end()); } else if (p.type == P_WAAAGH) waaaghs(i, p.x, b, out); else { b.cost = 0; b.rem = 0; charge2(i, RULES.charge_two_units ? p.x : -1, b, false, out); for (auto& o : out) if (o.k == CHARGE) o.cost = -1; } }
  bool recruitable(int i, int k, int kind, int sq) const { const Card& c = cd(i, k); if (kind == REBIRTH) return s[i].gone[k] && c.u >= 0 && !(RULES.reb_disc == 2 && !RULES.reb_hero && c.cat == HERO); if (!s[i].supply[k] || c.cat == FOGCAT || c.cat == LOWM) return false; if (fa(i).two && c.dk && (kind == SUPPORT || (sq & TROOP_))) return false; int q = sq & 7; return (!q || (c.sq & q)) && !(c.cat == HERO && (q || kind == SUPPORT)); }      // two decks (the author, 1 January 2027): Bolster takes cards of either deck, Support and the card of a Spawn only Troop cards
  void recruited(int i, int c, uint8_t* to, const Opt& o) { Side& a = s[i]; if (!a.supply[c]) return; a.supply[c]--; to[c]++; note(i, "recruit|" + cd(i, c).name); if (TAV) TAV->ev(*this, E_RECLUTA, i, c, to == a.hand); int u = cd(i, c).u; if (u >= 0) { for (int z = 0; z < fa(i).u[u].slots; z++) if (!leader(i, u) || RULES.rout_rec) { if (TAV && a.u[u + z].rout) TAV->ev(*this, E_FUORIROTTA, i, u + z); a.u[u + z].rout = 0; } if (o.extra == 4) a.drop |= 1 << u; } }
  void place(int i, int l, int t) { Side& a = s[i]; int w = l >= 0 ? freeSlot(i, l) : -1; if (w < 0 || t < 0 || !room(i, t)) return; int sm = a.u[w].smoke; a.u[w] = Unit(); a.u[w].smoke = sm; a.u[w].t = t; note(i, "counters placed"); if (TAV) TAV->ev(*this, E_ENTRA, i, w, t, 2); }

  // ---- apply. force: planning, the bits of the units that are hit (no dice, no draws)
  void apply(int i, const Opt& o, const Mask* f = nullptr, const int8_t* pick = nullptr, int npick = 0) {
#ifdef CROWDDBG
    for (int j = 0; j < 2; j++) for (int t = 0; t < N(); t++) if (crowd(j, t) > RULES.tile_limit) { printf("CROWD already: side %d (%s) tile %d: %d before %s\n", j, fa(j).name.c_str(), t, crowd(j, t), o.k >= 0 ? KNAME[o.k] : "?"); exit(1); }
    { printf("%s", ""); } int before[2][TN]; for (int j = 0; j < 2; j++) for (int t = 0; t < N(); t++) before[j][t] = crowd(j, t); int ut = o.u >= 0 ? s[i].u[o.u].t : -9, tut = o.tu >= 0 && o.tu < UN ? s[i].u[o.tu].t : -9;
    apply_(i, o, f, pick, npick); for (int j = 0; j < 2; j++) for (int t = 0; t < N(); t++) if (crowd(j, t) > RULES.tile_limit) printf("was %d; u %d at %d, tu %d at %d, place %d, path0 %d, tt %d, mask %x, x %d\n", before[j][t], (int)o.u, ut, (int)o.tu, tut, (int)o.place, (int)o.path[0], (int)o.tt, (unsigned)o.mask, (int)o.x);
    for (int j = 0; j < 2; j++) for (int t = 0; t < N(); t++) if (crowd(j, t) > RULES.tile_limit) { printf("CROWD side %d (%s) tile %d: %d after %s by side %d (%s), card %s, pend %d, np %d\n", j, fa(j).name.c_str(), t, crowd(j, t), o.k >= 0 ? KNAME[o.k] : "?", i, fa(i).name.c_str(), o.card >= 0 ? cd(i, o.card).name.c_str() : "-", (int)o.pend, (int)o.np); exit(1); } }
  void apply_(int i, const Opt& o, const Mask* f = nullptr, const int8_t* pick = nullptr, int npick = 0) {
#endif
    Side& a = s[i]; Side& e = s[1 - i]; force = f; me = i; repMod = 0; int k = o.k; int forced = -1;
    bool src = o.cost != 0;                                       // comes from the Waaagh! or Pain card: gains no points
    bool segue = false; if (o.pend) { Pend p = a.p[--a.np]; segue = p.type == P_REPO; if (segue && (p.x & 32)) forced = p.x & 31; if (p.type == P_INSP) repMod = p.x; if (p.type == P_FORCE) forced = o.u >= 0 ? o.u : cd(i, p.card).u;      // the counter that acted is suppressed
      if (p.type == P_ORDER && k != SKIP) { if (k != READYSELF) a.ordm |= 1 << o.u; note(i, "ordered actions"); if (p.x > 1) a.p[a.np++] = {P_ORDER, p.card, (int8_t)(p.x - 1)}; } } else a.hand[(int)o.card]--;
    if (log) { string n = o.pend && src && a.f == ORK ? "WAAAGH!" : o.card >= 0 ? cd(i, o.card).name : "WAAAGH!"; note(i, "act|" + n + "|" + KNAME[k]); if (src && o.cost > 0) { char b[60]; snprintf(b, 60, "card use|%d|%s", o.cost, KNAME[k]); note(i, b); } }
    if (k == HUNKER) { a.supply[(int)o.card]++; return check(); }
    if (!o.pend) a.play[(int)o.card]++;
    if (k == SKIP) return;
    if (a.f == CHA && k != READYSELF && !segue) a.res = std::min(5, a.res + 1 + (o.extra == 5 || o.extra == 6));      // DEFAULT: standing up and hunkering down are not actions
    int mover = k == TELEPORT ? o.tu : o.u, from0 = mover >= 0 && a.u[mover].ml ? a.u[mover].t : -1;
    if (o.up) { a.upused = 1; note(i, string("die|") + (a.die == WRATH ? "Wrath" : a.die == STRAT ? "Stratagem" : "Warp")); }
    int pu = o.card >= 0 ? cd(i, o.card).u : -1;
    if (o.place >= 0) { int sm = a.u[pu].smoke; a.u[pu] = Unit(); a.u[pu].smoke = sm; a.u[pu].t = o.place; if (((a.portals >> o.place) & 1) && (a.f == DRU || !home(i, o.place))) { if (a.f == DRU) a.u[pu].pb = 1; else a.gate = 1; note(i, "entered by Portal"); } note(i, "entered"); if (TAV) TAV->ev(*this, E_ENTRA, i, pu, o.place, ((a.portals >> o.place) & 1) && (a.f == DRU || !home(i, o.place))); }
    if (o.cost > 0) a.res = o.tor ? (RULES.torment_reset ? 0 : a.res - o.cost) : a.res - o.cost;
    if (o.rem > 0) a.p[a.np++] = {P_WAAAGH, o.card, o.rem};
    int here = o.u >= 0 ? a.u[o.u].t : -1;
    switch (k) {
      case READYSELF: a.u[o.u].sup = a.u[o.u].rout = 0; if (TAV) TAV->ev(*this, E_RIALZA, i, o.u); break;
      case MOVE: case STALK: walk(i, o.u, o.path, o.np); if ((o.extra == 1 || o.extra == 11) && on(i, o.u)) a.u[o.u].armor = o.extra == 1 ? 1 : 2; break;
      case EXPLORE: if (a.hand[fog(i)]) { a.hand[fog(i)]--; a.gone[fog(i)]++; if (TAV) TAV->ev(*this, E_TOLTA, i, fog(i)); if (!f) draw(i, 1); note(i, "Explore with a Recon"); } [[fallthrough]];
      case SCOUT: { a.u[o.u].watch = -1; int safe = here; for (int q = 0; q < o.np && on(i, o.u); q++) { int t = o.path[q]; if (!a.mk[t] && !((SC[sc].xx >> t) & 1)) { a.mk[t] = 1; if (TAV) TAV->ev(*this, E_ESPLORA, i, t); giveFog(i); } if (!hop(i, o.u, t, false, false, safe)) break; } if (o.extra == 7 && on(i, o.u)) { int t = a.u[o.u].t; if (!((a.portals >> t) & 1) && __builtin_popcount(a.portals) < 3) { a.portals |= 1u << t; note(i, "Portals opened"); } } break; }
      case TELEPORT: { int8_t t = o.tt; walk(i, o.tu, &t, 1, true); if (o.extra == 1 && on(i, o.tu)) a.u[o.tu].armor = 1; break; }
      case LEAD: walk(i, o.u, o.path, o.np); for (int u = 0; u < nu(i); u++) if ((o.mask >> u) & 1) walk(i, u, o.path, o.np); break;
      case GUIDE: walk(i, o.tu, o.path, o.np); break;
      case CONTROL: if (RULES.libro && gateAt(1 - i, here) && !prende(i, o.u, here, false)) { closeGate(1 - i, here); break; } if (a.mk[here] == 2) { bval++; note(i, "beacon raised"); if (TAV) TAV->ev(*this, E_PUNTI, i, here, 1); break; } if (pts(here)) { note(i, "objectives taken"); if (!a.mk[here]) note(i, "objectives taken unscouted"); note(i, "taken by|" + ui(i, o.u).name); if (e.mk[here] == 2) note(i, "objectives taken from the enemy"); if (pts(here) == 3 && e.mk[here] != 2 && log && !log->c.count("0|first on the stronghold") && !log->c.count("1|first on the stronghold")) note(i, "first on the stronghold"); } if (SC[sc].v3 && SC[sc].kind == 7 && i == 1 && pts(here)) { e.mk[here] = 1; note(i, "hills cleared"); if (TAV) TAV->ev(*this, E_CONTROLLO, i, here, 2); break; } a.mk[here] = 2; if (TAV) TAV->ev(*this, E_CONTROLLO, i, here, e.mk[here] == 2); if (e.mk[here] == 2) e.mk[here] = 1; if ((e.portals >> here) & 1) closeGate(1 - i, here); break;
      case BOLSTER: case SUPPORT: for (int q = 0; q < npick && q < o.x; q++) recruited(i, pick[q], k == SUPPORT ? a.hand : a.disc, o); break;
      case SPAWN: { int l = brood(i, o.sq); place(i, l, o.tt); place(i, l, o.ct); for (int q = 0; q < npick && q < 1; q++) recruited(i, pick[q], o.x2 ? a.disc : a.hand, o); break; }
      case MUSTER: place(i, brood(i, o.sq), o.tt); for (int q = 0; q < npick && q < o.x; q++) recruited(i, pick[q], o.k == MUSTER && o.ct == 1 ? a.hand : a.disc, o); break;
      case RELAY: if (!f) { draw(i, o.x, 1); note(i, "cards drawn in the turn", o.x); } break;
      case SHADOW: e.noup = 1; break;
      case SURGE: { a.surge = RULES.surge_next && init != i ? 2 : 1; auto go = [&](int u) { if (a.u[u].sup) { a.u[u].sup = 0; note(i, "stood up by Synaptic Surge"); if (TAV) TAV->ev(*this, E_RIALZA, i, u); } else if (a.np < 13) a.p[a.np++] = {P_SURGE, o.card, (int8_t)u}; };
        for (int g = nu(i) - 1; g >= 0; g--) if (fa(i).u[g].cat == SERGEANT && on(i, g) && !a.u[g].rout) { for (int u = 0; u < nu(i); u++) if (a.u[u].t == a.u[g].t && !a.u[u].rout && !fa(i).u[u].dk && (fa(i).u[u].sq & fa(i).u[g].sq)) go(u); go(g); } break; }
      case TRENCH: { note(i, "trench"); int l = G(i, o.u); for (int z = 0; z < fa(i).u[l].slots; z++) if (on(i, l + z) && a.u[l + z].t == a.u[o.u].t) a.u[l + z].trench = 1; break; }
      case GMOVE: if (TAV && !f && TAV->umano(i)) { gruppo(i, o.u, o.x, o.x2); break; } else { int8_t path[4][3], np[4], who[4]; int n = gmoves(i, o.u, o.tt, o.x, path, np, who); for (int z = 0; z < n; z++) { const int t0 = a.u[who[z]].t; walk(i, who[z], path[z], np[z]); if (RULES.libro && a.u[who[z]].t != t0) a.u[who[z]].ml = 0; } note(i, "counters moved by Group Move", n); break; }
      case ORDER: a.ordt = o.src; a.ordq = o.sq; a.ordm = 0; a.ordv = o.u < 0 || fa(i).u[o.u].comm; if (a.np < 13) a.p[a.np++] = {P_ORDER, o.card, o.x}; break;
      case REBIRTH: for (int q = 0; q < npick && q < o.x; q++) { int c = pick[q]; if (a.gone[c]) { a.gone[c]--; (RULES.reb_disc == 2 ? a.hand : RULES.reb_disc ? a.disc : a.supply)[c]++; note(i, "reborn|" + cd(i, c).name); note(i, "cards back by Rebirth"); } } break;
      case COMMAND: if (!f) { int c = draw(i, o.x); note(i, "cards drawn in the turn", o.x); if (src && a.f == ORK && c >= 0 && cd(i, c).u >= 0) a.cmdin |= 1 << cd(i, c).u; } break;
      case CONCEAL: for (int q = 0; q < std::max<int>(1, o.x); q++) giveFog(1 - i); break;
      case RECON: case PRECON: a.hand[fog(i)]--; a.gone[fog(i)]++; if (TAV) TAV->ev(*this, E_TOLTA, i, fog(i)); if (!f) draw(i, 1); if (k == PRECON) e.u[o.tu].poison++; break;
      case INSPIRE: case FORCE: { int ty = k == FORCE ? P_FORCE : P_INSP; int8_t bon = k == FORCE ? fromCommissar(i, o.card) : o.extra == 9 ? 16 : o.extra == 3; if (o.tt >= 0) a.p[a.np++] = {(int8_t)ty, o.tt, bon}; a.p[a.np++] = {(int8_t)ty, o.tu, (int8_t)(bon ? bon : o.extra == 8)}; break; }
      case FORESEE: if (!f) { draw(i, 2); note(i, "cards drawn in the turn", 2); if (total(a.hand, nk(i))) a.p[a.np++] = {P_FORE, o.card, 0}; } break;
      case PUTBACK: a.hand[(int)o.x]--; a.deck[(int)o.x]++; a.top = o.x; break;
      case READY: if (o.mask) { for (int u = 0; u < nu(i); u++) if ((o.mask >> u) & 1) { a.u[u].sup = 0; if (TAV) TAV->ev(*this, E_RIALZA, i, u); } } else { a.u[o.tu].sup = 0; if (TAV) TAV->ev(*this, E_RIALZA, i, o.tu); } break;
      case OATH: a.oath = o.tu; a.oathb = o.extra == 2 ? 2 : 1; break;
      case SMOKE: a.smoke |= 1 << here; a.u[G(i, o.u)].smoke++; break;
      case OVERWATCH: a.u[o.u].watch = o.tt; break;
      case MINE: for (int t : {(int)o.tt, (int)o.ct}) if (t >= 0) { mines[i] |= MM(1) << SC[sc].ed[here][t]; (cd(i, o.card).sq == A_ ? a.mines : a.mines2)++; } break;
      case PORTAL: if (o.ct >= 0) a.portals &= ~(1u << o.ct); if (o.tt >= 0) a.portals |= 1u << o.tt; note(i, "Portals opened"); if (o.x >= 2) a.p[a.np++] = {P_PORTAL, o.card, o.tt}; break;
      case DESPOIL: if (e.mk[here] == 2 && pts(here)) { if (SC[sc].lock || (SC[sc].v3 && SC[sc].kind == 3 && i == 1)) break; e.mk[here] = 1; note(i, "objectives despoiled"); break; } e.mk[here] = 0; if (e.deck[fog(1 - i)]) { e.deck[fog(1 - i)]--; e.supply[fog(1 - i)]++; e.top = -1; } break;
      case JUICE: a.u[o.tu].juice = 1; break;
      case PLUS1: a.plus1++; break;
      case PAIN2: a.res = std::min(6, a.res + 2); break;
      case MARKL: e.u[o.tu].ml = 1; note(i, "units marked"); if (o.tt >= 0) { e.u[o.tt].ml = 1; note(i, "units marked"); } break;
      case PACT: if (RULES.pact_draw && !f) draw(i, RULES.pact_draw); a.pact = 1; if (RULES.pact_free && !o.pend) { a.play[(int)o.card]--; a.hand[(int)o.card]++; } if (o.tu < 0) { note(i, "Dark Pact only to draw"); break; } a.u[o.tu].marks += o.x; note(i, "Marks", o.x); if (log) note(i, "Marks on|" + ui(i, o.tu).name, o.x); break;
      default: autore = i; fight(i, o, here, src); autore = fg = -1; }
    if (o.k == CHARGE && o.cost == 4 && o.x2) { a.p[a.np++] = {P_CHARGE, o.card, o.u}; }
    if (from0 >= 0 && a.u[mover].t >= 0 && a.u[mover].t != from0) a.u[mover].ml = 0;
    if (k == REPO && !o.np && !f && TAV && TAV->umano(i)) { vector<Opt> v; dopoRepo(i, o.card, o.u, v); if (!v.empty()) { a.p[a.np++] = {P_REPO, o.card, (int8_t)(o.u + (forced >= 0 ? 32 : 0))}; forced = -1; } }      // a person moves after seeing the dice; who is forced is suppressed at the end
    repMod = 0; if (forced >= 0 && (k != SKIP || segue)) suppress(i, forced); check(); }

  void fight(int i, const Opt& o, int here, bool src) { Side& a = s[i]; int k = o.k; int u = o.u; Hit h[24]; int n = 0; bool cut = k == CUT;
    if (cut) { n = attacks(i, o, h); walk(i, u, o.path, o.np); if (!on(i, u)) return; }
    if (moveFirst(k) || k == JUMP) { if (o.np && !walk(i, u, o.path, o.np, false, k == JUMP)) return; if (k == JUMP) a.u[u].watch = -1; }
    if (o.ct >= 0 && o.ct != here) { int8_t t = o.ct; if (!walk(i, u, &t, 1)) return; }
    Opt q = o; q.pend = false; q.place = -1; if (moveFirst(k)) { q.mv = o.np > 0; q.np = 0; } if (o.src < 0 && u >= 0) { q.ct = -1; if (moveFirst(k) || k == JUMP || charges(k) || (k == REPO && o.ct >= 0)) q.src = a.u[u].t; }
    if (TAV && !force && !cut && !o.port && q.tu >= 0 && TAV->umano(1 - i) && !onTile(combo(k) ? o.k2 : k)) { int op[UN]; const int m = guards(1 - i, q.tu, op); if (m > 1) fg = TAV->scegli(*this, D_GUARDIA, 1 - i, op, m, guard(1 - i, q.tu), q.tu, i); }
    if (!cut) n = attacks(i, q, h); if (TAV && !force) TAV->ev(*this, E_ATTACCO, i, u, cut ? here : q.src >= 0 ? q.src : u >= 0 ? a.u[u].t : -1, combo(k) ? o.k2 : k, cut ? -1 : o.tt); if (TAV && !force) for (int z = 0; z < n; z++) TAV->ev(*this, E_BERSAGLIO, h[z].j, h[z].u, h[z].tn, h[z].dice, z | n << 8 | (h[z].g ? 1 << 16 : 0));
    int kk = combo(k) ? o.k2 : k; bool mlk = o.tu >= 0 && n && marked(i, kk, o.tu); if (mlk) { s[1 - i].u[o.tu].ml = 0; note(i, "Markerlights used"); } bool am = (kk == ATTACK || kk == MELEE) && u >= 0; if (am && a.plus1 && n) a.plus1--;
    bool any = false; int from = q.src >= 0 ? q.src : u >= 0 ? a.u[u].t : -1; if (log && !suppr(kk)) { note(i, "attacks", n > 0); } if (log && n && u >= 0 && tdie(i, u)) note(i, "attacks with the Together die");
    for (int z = 0; z < n; z++) { int j = h[z].j, x = h[z].u; if (x >= GATE) { int t = cut ? o.path[x - GATE] : o.tt; if (gateAt(j, t) && roll(j, x, h[z].tn, h[z].dice, h[z].sides)) closeGate(j, t); continue; } if (!on(j, x)) continue; if (log && !suppr(kk)) note(i, "hits expected", pHit(h[z].tn, h[z].dice, h[z].sides)); if (!roll(j, x, h[z].tn, h[z].dice, h[z].sides)) continue;
      if (suppr(kk)) { suppress(j, x); continue; } any |= j != i; if (h[z].g) { s[j].bg = 1; note(j, "hits taken by Bodyguards"); } if (log) note(i, "wounds|" + (o.card >= 0 && !(src && o.src >= 0) ? cd(i, o.card).name : string("faction card")));
      casualty(j, x); if (!on(j, x) || s[j].u[x].rout || from < 0) continue; int t = s[j].u[x].t, ad[8], m = adj(t, ad), c[8], cn = 0;
      if ((kk == PUSHA || kk == PUSHC) && !ui(j, x).nopush) { for (int w = 0; w < m; w++) if (dist(from, ad[w]) > dist(from, t)) c[cn++] = ad[w]; shift(j, x, c, cn, 1); }
      if (kk == PULLA && !ui(j, x).nopush) { for (int w = 0; w < m; w++) if (dist(from, ad[w]) < dist(from, t)) c[cn++] = ad[w]; shift(j, x, c, cn, 2); }
      if (kk == FLAME && TAV && !force && TAV->umano(i)) { for (int w = 0; w < m; w++) if (s[j].mk[ad[w]] && room(j, ad[w])) c[cn++] = ad[w]; if (cn) { c[cn++] = -1; const int d = TAV->scegli(*this, D_SPOSTA, i, c, cn, -1, j * 32 + x, 3); if (d >= 0) { c[0] = d; shift(j, x, c, 1, 3); if (on(j, x) && s[j].u[x].sup) { s[j].u[x].sup = 0; TAV->ev(*this, E_RIALZA, j, x); } } } }      // the manual: any tile its owner has scouted or controls, and only if the attacker wants
      else if (kk == FLAME && pts(t)) { for (int w = 0; w < m; w++) if (s[j].mk[ad[w]] && !pts(ad[w])) c[cn++] = ad[w]; if (cn) { shift(j, x, c, cn); if (on(j, x)) s[j].u[x].sup = 0; } } }
    // The author, 29 December, 23:58: 1 Waaagh! for each unit the attack targets (a Grenade on two units gives 2). DEFAULT: enemy units only, so an attack on a Portal alone gives none
    int foes = 0; for (int z = 0; z < n; z++) foes += h[z].j != i && h[z].u < GATE;      // one for each attack rolled against an enemy counter, the same unit again included (the author, 30 December)
    if (!src && !cut) { if (a.f == ORK && n && (!suppr(kk) || (RULES.suppress_waaagh && kk != JUMP))) a.res = std::min(cap(i), std::max<int>(a.res, 0) + (RULES.waaagh_units ? foes : 1)); if (a.f == DRU && any) a.res = std::min(6, a.res + 1); }
    if (k == REPO && o.np && on(i, u) && !a.u[u].sup) { bool tp = false; for (auto& q : cd(i, o.card).a) tp |= q.k == TELEPORT; walk(i, u, o.path, o.np, tp); } }

  // ---- winning
  bool fullRout(int j) const { for (int u = 0; u < nu(j); u++) if (on(j, u) && !s[j].u[u].rout && ui(j, u).control) return false; return true; }
  bool noCards(int j) const { for (int k = 0; k < nk(j); k++) if (cd(j, k).u >= 0 && s[j].cnt(k)) return false; return true; }
  int goal(int i) const { return SC[sc].goal[i] ? SC[sc].goal[i] : target(); }
  // scenario 2: a point for each unit, not for each counter. DEFAULT: a unit with several counters scores 1 if one of its ready counters is on an objective its side controls
  int onObj() const { int n = 0; for (int u = 0; u < nu(1); u++) { if (G(1, u) != u) continue; bool y = false; for (int z = 0; z < fa(1).u[u].slots; z++) { const Unit& x = s[1].u[u + z]; y |= x.t >= 0 && pts(x.t) && s[1].mk[x.t] == 2 && !x.sup && !x.rout; } n += y; } return n; }
  int target() const { return SC[sc].kind == 1 && RULES.sc2_target ? RULES.sc2_target : SC[sc].target; }
  int held() const { int m = 0; for (int t = 0; t < N(); t++) if (pts(t)) { bool d = false, x = false; for (int u = 0; u < nu(1); u++) d |= s[1].u[u].t == t && !s[1].u[u].sup && !s[1].u[u].rout && ui(1, u).control; for (int u = 0; u < nu(0); u++) x |= s[0].u[u].t == t && !s[0].u[u].rout; m += d && !x; } return m; }
  bool cardsRout() const { return RULES.cards_rout && SC[sc].kind == 0 && SC[sc].routEnds && SC[sc].beacon < 0; }
  void roundEnd() { for (auto& a : s) { if (a.surge) a.surge--; a.noup = 0; } }      // Synaptic Surge and Shadow in the Warp last for the round
  int holdTiles() const { int n = 0; for (int t = 0; t < N(); t++) if (pts(t) && s[1].mk[t] == 2) for (int u = 0; u < nu(1); u++) if (s[1].u[u].t == t && !s[1].u[u].sup && !s[1].u[u].rout) { n++; break; } return n; }      // Hold: a tile scores once
  // Scenario book v2: goals first, then a Full Rout for the sides that win by it, then no unit cards left loses
  void check3() { const Scen& q = SC[sc]; int r[2] = {0, 0}; for (int i = 0; i < 2; i++) { int j = 1 - i; bool g = q.kind == 0 ? op(i) >= goal(i) : q.kind == 5 ? s[i].score >= q.target : q.kind != 2 && (i ? s[1].score >= q.target : op(0) >= goal(0)); if (g) r[i] = 1; else if (q.rwin[i] && fullRout(j)) r[i] = 2; else if (noCards(j)) r[i] = 4; }
    if (q.kind == 5 && r[0] == 1 && r[1] == 1 && s[0].score != s[1].score) { winner = s[1].score > s[0].score; reason = 1; return; }
    if (q.lock && !r[0] && !r[1]) { bool left = false; for (int t = 0; t < N(); t++) left |= pts(t) && s[0].mk[t] != 2 && s[1].mk[t] != 2; if (!left) { winner = op(0) == op(1) ? init : op(1) > op(0); reason = 1; return; } }
    if (r[0] && r[1]) winner = init; else if (r[0]) winner = 0; else if (r[1]) winner = 1; if (winner >= 0) reason = r[(int)winner]; }
  // the end of a round in the scenario book v2
  int evacUnit() const { const int p = SC[sc].pad; if (p < 0 || s[1].mk[p] != 2) return -1; int b = -1, bn = 0, all = 0; for (int k = 0; k < nk(1); k++) if (cd(1, k).u >= 0) all += s[1].cnt(k); for (int u = 0; u < nu(1); u++) { const Unit& x = s[1].u[u]; if (x.t != p || x.sup || x.rout) continue; int n = 0; for (int k = 0; k < nk(1); k++) if (cd(1, k).u == G(1, u)) n += s[1].disc[k] + s[1].deck[k]; if (n > bn) bn = n, b = u; } return b >= 0 && (all > 1 || s[1].score + 1 >= SC[sc].target) ? b : -1; }
  void end3() { const Scen& q = SC[sc]; if (q.kind == 3) s[1].score += holdTiles(); else if (q.kind == 5) for (int i = 0; i < 2; i++) s[i].score += op(i);
    else if (q.kind == 6 && round >= 4 && TAV && TAV->umano(1)) evacua(); else if (q.kind == 6 && round >= 4) { int u = evacUnit(); if (u >= 0) { Side& a = s[1]; const int g = G(1, u); int b = -1; for (uint8_t* z : {a.disc, a.deck}) { for (int k = 0; k < nk(1); k++) if (cd(1, k).u == g && z[k] && (b < 0 || z[k] > z[b])) b = k; if (b >= 0) { z[b]--; if (z == a.deck) a.top = -1; break; } } a.gone[b]++; a.score++; note(1, "cards evacuated"); if (TAV) TAV->ev(*this, E_EVACUA, 1, u, b); bool any = false; for (int k = 0; k < nk(1); k++) any |= cd(1, k).u == g && a.cnt(k); if (!any) for (int w = 0; w < nu(1); w++) if (on(1, w) && G(1, w) == g) leave(1, w); } }
    else if (q.kind == 7 && op(0) < 2) { s[1].score++; note(1, "stars"); }      // the author, 1 January 2027: no strikes any more, only the star
    check(); }
  void check() { if (winner >= 0) return; morale(); if (SC[sc].v3) { check3(); return; } int kd = SC[sc].kind, r[2] = {0, 0}; for (int i = 0; i < 2; i++) { int j = 1 - i;
      if ((kd == 0 || ((kd == 3 || kd == 4) && i == 0)) && op(i) >= goal(i)) r[i] = 1; else if (kd == 3 && i == 1 && RULES.sc2_mode && s[1].score >= RULES.sc2_target) r[i] = 3; else if ((kd == 2 || kd == 4 || (kd == 1 && i == 0)) && fullRout(j)) r[i] = 2; else if (kd == 1 && i == 1 && s[1].score >= target()) r[i] = 3; else if (RULES.out_of_cards && !cardsRout() && noCards(j)) r[i] = 4; }
    if (!r[0] && !r[1] && SC[sc].routEnds && (fullRout(0) || fullRout(1))) { int a = op(0), b = op(1); winner = a == b ? init : b > a; reason = 2; return; }
    if (!r[0] && !r[1] && cardsRout() && (noCards(0) || noCards(1))) { int a = op(0), b = op(1); winner = a == b ? init : b > a; reason = 4; return; }
    if (r[0] && r[1]) winner = init; else if (r[0]) winner = 0; else if (r[1]) winner = 1; if (winner >= 0) reason = r[(int)winner]; }

  // ---- turns
  // two entry markers: the player chooses (the author, 30 December). The simulated player takes the tile nearer to the objectives it does not control
  int nearer(int i) const { double b[2] = {0, 0}; for (int k = 0; k < 2; k++) for (int t = 0; t < N(); t++) if (pts(t)) b[k] += pts(t) / (1.0 + dist(dep(i, k), t)); return b[1] > b[0]; }
  void setup(int scen, int f0, int f1, Rng& r) { *this = Game(); sc = scen; rng = &r; int ff[2] = {f0, f1}; if (SC[sc].drop) for (int k = 0; k < 2; k++) { int t; do t = SC[sc].dropT[r.below(10) + r.below(10)]; while (t < 0); dz[k] = t; }     // parachute drop: each squad of side 0 lands on the tile two dice give
    for (int i = 0; i < 2; i++) { Side& a = s[i]; a.f = ff[i]; uint32_t posti = 0; int posto[UN]; for (int k = 0; k < nk(i); k++) a.supply[k] = cd(i, k).n;
      vector<std::pair<string, int>> st0 = fa(i).start; if (SC[sc].force[i] & 4) { const string sk = "?"; st0.erase(std::remove_if(st0.begin(), st0.end(), [&](const std::pair<string, int>& q) { for (int k = 0; k < nk(i); k++) if (cd(i, k).cat == SCT && (cd(i, k).name == q.first || sk + cd(i, k).unit == q.first)) return true; return false; }), st0.end()); } for (auto& fc : forceCards((int)a.f, SC[sc].force[i])) st0.push_back({fc, 1});
      for (auto& q : st0) for (int n = 0; n < q.second; n++) { int k = q.first == "FOG" ? fog(i) : -1; if (k < 0 && q.first[0] == '?') { vector<int> v; for (int z = 0; z < nk(i); z++) if (cd(i, z).unit == q.first.substr(1) && cd(i, z).name.find("marksman") == string::npos) for (int w = 0; w < a.supply[z]; w++) v.push_back(z); k = v[r.below(v.size())]; } if (k < 0) k = fa(i).card(q.first); if (TAV && TAV->umano(i) && k >= 0 && !cd(i, k).unit.empty()) { int op[K], m = 0; for (int z = 0; z < nk(i); z++) if (cd(i, z).unit == cd(i, k).unit && cd(i, z).name.find("marksman") == string::npos && a.supply[z]) op[m++] = z; if (m > 1) k = TAV->scegli(*this, D_VARIANTE, i, op, m, k, cd(i, k).u, n); }
        if (k < 0 || !a.supply[k]) { fprintf(stderr, "bad starting card %s\n", q.first.c_str()); exit(1); } a.supply[k]--; a.deck[k]++; if (cd(i, k).u >= 0) { int q = ui(i, cd(i, k).u).sq; const int ct = ui(i, cd(i, k).u).cat; a.u[cd(i, k).u].t = dep(i, q == A_ || (RULES.libro && ct == HEAVY) ? 0 : q == B_ ? 1 : !SC[sc].v2 ? nearer(i) : ct == INF || ct == HEAVY ? 0 : ct == ASLT ? 1 : r.below(2)); if (SC[sc].v3 && ct == SCT) a.u[cd(i, k).u].t = SC[sc].sct[i][q == A_ ? 0 : q == B_ ? 1 : a.u[cd(i, k).u].t == dep(i, 1) && dep(i, 0) != dep(i, 1) ? 1 : dep(i, 0) == dep(i, 1) ? 0 : 0]; if (SC[sc].v3 && ct == HERO) a.u[cd(i, k).u].t = dep(i, 0); if (TAV && TAV->umano(i) && SC[sc].v3 && ct == SCT && q != A_ && q != B_ && SC[sc].sct[i][0] != SC[sc].sct[i][1]) { const int cu = cd(i, k).u; if (!((posti >> cu) & 1)) { const int op[2] = {SC[sc].sct[i][0], SC[sc].sct[i][1]}; posto[cu] = TAV->scegli(*this, D_INGRESSO, i, op, 2, a.u[cu].t == op[1] ? op[1] : op[0], cu); posti |= 1u << cu; } a.u[cu].t = posto[cu]; } } }
      for (int t = 0; t < N(); t++) a.mk[t] = ((SC[sc].ct[i] >> t) & 1) ? 2 : (SC[sc].sc[i] >> t) & 1; if (!i && SC[sc].drop) for (int k = 0; k < 2; k++) if (!a.mk[dz[k]]) a.mk[dz[k]] = 1; a.die = r.below(3); a.res = a.f == ORK ? 1 : 0; if (a.f == CHA) for (int z = 0; z < std::min(3, RULES.start_stage); z++) { a.stage = z + 1; bool alt = RULES.start_stage == 4; for (int u = 0; u < nu(i); u++) if (fa(i).u[u].st == z && fa(i).u[u].name != (alt ? "Berzerkers" : "Legionaries") && fa(i).u[u].name != (alt ? "Havocs" : "Exalted")) a.asc |= 1 << u; } }
    init = r.below(2); if (SC[sc].startInit >= 0) init = SC[sc].startInit; }
  void startTurn(int i) { Side& a = s[i]; a.upused = 0; a.gate = 0; if (!RULES.smoke_forever) a.smoke = 0; s[0].bg = s[1].bg = 0; for (int z = 0; z < 2; z++) for (int u = 0; u < nu(z); u++) s[z].u[u].hit = 0; for (int u = 0; u < nu(i); u++) { a.u[u].armor = 0; if (int z = a.u[u].juice) { a.u[u].juice = 0; if (z == 2 || !RULES.juice_pay) casualty(i, u); } } check(); }
  // what the two-deck factions look like when their turn ends: how often their units are in Synapse or in Vox, how many counters each unit has
  void census(int i) { if (!log || !fa(i).two) return; const Side& a = s[i]; note(i, "turns"); for (int u = 0; u < nu(i); u++) { const UnitInfo& q = fa(i).u[u]; if (!on(i, u)) continue;
      if (q.syn && q.grp == u) note(i, inSyn(i, u) ? "units in Synapse at the end of the turn" : "units outside Synapse at the end of the turn"); else if (q.syn && !on(i, q.grp) && routedOf(i, q.grp) < 0) { int sl[4]; slotsOn(i, q.grp, sl); if (sl[0] == u) note(i, inSyn(i, u) ? "units in Synapse at the end of the turn" : "units outside Synapse at the end of the turn"); }
      if (q.vox) note(i, inVox(i, u) ? "Guardsmen counters in Vox at the end of the turn" : "Guardsmen counters outside Vox at the end of the turn");
      if (q.slots > 1) { note(i, "counters of " + fa(i).u[q.grp].name + " at the end of the turn"); if (together(i, u) >= 2) note(i, "counters with Together at the end of the turn"); } if (a.u[u].trench) note(i, "counters in a Trench at the end of the turn"); }
    int lm = fa(i).lm; if (lm >= 0 && a.cnt(lm)) note(i, "turns with Low Morale in the deck"); }
  void endTurn(int i) { Side& a = s[i]; census(i); a.ordm = 0; if (a.f == ORK) { note(i, "Waaagh! at the end of the turn", a.res); if (a.res >= 6 && weirdOn(i)) { int n = a.res >= 8 ? 2 : 1; note(i, "Overload", n); while (n--) if (weirdOn(i)) { int w = weird(i); a.u[w].juice = 0; casualty(i, w); } } a.res = std::max(1, a.res - RULES.waaagh_decay); }
    if (a.f == DRU) note(i, "Pain at the end of the turn", a.res);
    for (int k = 0; k < nk(i); k++) { a.disc[k] += a.hand[k] + a.play[k]; a.hand[k] = a.play[k] = 0; } a.np = 0; a.plus1 = 0; a.drop = a.cmdin = 0; if (a.f == CHA) { note(i, "Favor at the end of the turn", a.res); a.res = 0; a.pact = 0; } a.oathb = std::min<int>(a.oathb, 1); for (int u = 0; u < nu(i); u++) a.u[u].pb = 0; for (int u = 0; u < nu(1 - i); u++) s[1 - i].u[u].poison = 0; check(); }
  // end of the round, after the bid cards are discarded: one Ascension at most, because it removes every Mark
  void ascend(int i) { Side& a = s[i]; if (a.f != CHA || a.stage > 2) return; int b = -1; double bv = -1; for (int u = 0; u < nu(i); u++) if (ascends(i, u) && a.u[u].marks >= needs(i, u)) { double v = 0; for (int k = 0; k < nk(i); k++) if (cd(i, k).u == u) v += a.cnt(k) + .4 * a.supply[k]; if (v > bv) bv = v, b = u; } if (b < 0) return; if (TAV && TAV->umano(i)) { int op[UN], m = 0; for (int u = 0; u < nu(i); u++) if (ascends(i, u) && a.u[u].marks >= needs(i, u)) op[m++] = u; if (m > 1) b = TAV->scegli(*this, D_ASCESA, i, op, m, b); }
    if (TAV) TAV->ev(*this, E_ASCESA, i, b, a.stage); int st = a.stage++; for (int u = 0; u < nu(i); u++) { a.u[u].marks = 0; if (u == b || (st == 0 && fa(i).u[u].st == 0)) { a.asc |= 1 << u; a.u[u].sup = 0; } } for (int z = 0; z < RULES.asc_bolster; z++) { int c = -1; for (int k = 0; k < nk(i); k++) if (a.supply[k] && cd(i, k).u >= 0 && (cd(i, k).u == b) && (c < 0 || a.supply[k] > a.supply[c])) c = k; if (c >= 0) { a.supply[c]--; a.disc[c]++; } } note(i, "Ascension " + std::to_string(st + 1)); note(i, "Ascension round " + std::to_string(st + 1), round); note(i, "ascended|" + ui(i, b).name); }
};
