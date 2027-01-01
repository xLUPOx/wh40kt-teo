// Cards of the nine factions (Space Marines, Orks, Necrons, Drukhari, T'au Empire, Chaos, Aeldari, Tyranids, Astra Militarum):
// Card List as read on 30 December 2026 (sheet revision 284; SUMMARY up to point 218 for Tyranids and Astra Militarum: Astra deck of 43 cards).
// Unofficial pitch prototype. Warhammer 40,000 and all faction and unit names are trademarks of
// Games Workshop Ltd. Undaunted is a trademark of Osprey Games. No affiliation or endorsement is
// implied. Rules text drafted with AI assistance.
#pragma once
#include <algorithm>
#include <cstdint>
#include <cstring>
#include <map>
#include <string>
#include <vector>
using std::string; using std::vector;

enum Kind : int8_t { MOVE, STALK, SCOUT, TELEPORT, JUMP, LEAD, GUIDE, CUT,
  ATTACK, MELEE, CHARGE, BREACH, PUSHA, PULLA, PUSHC, FLAME, PIERCE, DEMO, GRENADE, BOMB,
  SUPPRESS, AREAS, TILES, ASSAULT, REPO, BACKSTEP,
  BOLSTER, SUPPORT, COMMAND, INSPIRE, FORCE, READY, CONTROL, CONCEAL, RECON, PRECON,
  OATH, SMOKE, OVERWATCH, MINE, PORTAL, DESPOIL, JUICE, WAAAGH, TORMENT, PAIN2, MARKL, PACT,
  HUNKER, READYSELF, SKIP, PLUS1, REBIRTH, FORESEE, PUTBACK,
  SPAWN, MUSTER, GMOVE, ORDER, RELAY, TRENCH, EXPLORE, SURGE, SHADOW, NKIND };      // Tyranids and Astra Militarum
static const char* KNAME[] = {"Move","Stalk","Scout","Teleport","Jump","Lead","Guide","Ride Through",
  "Attack","Melee Attack","Charge","Breach","Push Attack","Pull Attack","Push Charge","Flame","Pierce","Demo","Grenade","Bomb",
  "Suppress","Area Suppress","Tile Suppress","Assault","Reposition","Backstep",
  "Bolster","Support","Command","Inspire","Force","Ready","Control","Conceal","Recon","Poison Recon",
  "Oath","Smoke","Overwatch","Mine","Portal","Despoil","Fighting Juice","WAAAGH!","Torment","+2 Pain","Markerlight","Dark Pact",
  "Hunker","Ready self","Skip","+1","Rebirth","Foresight","Put back",
  "Spawn","Muster","Group Move","Order","Relay","Trench","Explore","Synaptic Surge","Shadow in the Warp"};
enum Sym : int8_t { WRATH, STRAT, WARP };
enum Cat : int8_t { HERO, GENERAL, SERGEANT, INF, ASLT, SCT, HEAVY, SPECIAL, FOGCAT, LOWM };
enum Fac { SM, ORK, NEC, DRU, TAU, CHA, AEL, TYR, AM, NFAC };
static const char* FNAME[] = {"SM", "ORK", "NEC", "DRU", "TAU", "CHA", "AEL", "TYR", "AM"};

struct Act { int8_t k; int8_t x = 0, lo = 0, hi = 9, sq = 0; };          // sq: 0 any, 1 A, 2 B, 3 both, 4 C; +8 only cards of the command deck; +16 on a Bolster: "or Bolster 1 for the command deck"
struct Up { int8_t sym, idx; Act a; int8_t extra; };                      // extra: 1 Defense 7, 2 Oath +2, 3 Inspire +1, 4 Drop Pod, 5 two Favor (idx -1: any action), 6 +1 Favor, 8 Inspire +1 for one card only, 9 Inspire with 1 more attack die
struct Thr { int8_t mv, lo, hi, dice; bool ign, wound; };                 // attacks of a card, for the players
struct Card { string name, unit; int8_t cat, sq, init, df, n; vector<Act> a; vector<Up> up; int8_t u = -1; vector<Thr> thr; bool wounds = false; int8_t dk = 0; };      // dk: 1 a card of the command deck (Synapse, Command)
// A unit with several counters takes one slot for each counter, one after the other: grp is the first of them, the one its cards name
struct UnitInfo { string name; int8_t cat, sq, df; bool nosupp = false, nopush = false, undying = false, guards = false, control = false, stealth = false, nocover = false, flying = false; uint16_t gm = 0; int8_t st = -1, need = 0;   // st, need: Ascension this unit can take, Marks it needs
  int8_t grp = -1, slots = 1, dk = 0;      // first slot of the unit, counters it can have, deck of its cards
  int8_t syn = 0, give = 0, gsq = 0;       // syn: 1 needs Synapse to act, 2 loses Stealth outside it; give, gsq: gives Synapse or Vox within this many tiles to these squads (16: units with no squad)
  bool vox = false, sgt = false, comm = false; float val = -1; };      // needs Vox; sergeant or hero counter that keeps Low Morale away; Commissar; value for the players (-1: by category)
struct Faction { string name; vector<Card> c, alt; vector<UnitInfo> u, altu; int fog;   // alt: the black cards of the Chaos, one for each card
  vector<std::pair<string, int>> start; bool rout = false; bool two = false; int lm = -1; std::map<string, int> multi;      // two decks; card number of Low Morale; counters of the units that have several
  int card(const string& s) const { for (size_t i = 0; i < c.size(); i++) if (c[i].name == s) return i; return -1; }
  int unit(const string& s) const { for (size_t i = 0; i < u.size(); i++) if (u[i].name == s) return i; return -1; } };
static Faction F[NFAC];
static const int A_ = 1, B_ = 2, C_ = 4, TROOP_ = 8, NOSQ_ = 16;      // TROOP_: only Troop cards (the card that comes with a Spawn)

inline bool wounds(int k) { return (k >= ATTACK && k <= BOMB) || k == ASSAULT || k == REPO || k == BACKSTEP; }
inline bool combo(int k) { return k == ASSAULT || k == REPO || k == BACKSTEP; }
inline bool moveFirst(int k) { return k == ASSAULT || k == BACKSTEP; }
inline bool suppr(int k) { return k == SUPPRESS || k == AREAS || k == TILES || k == JUMP; }
inline bool ignores(int k) { return k == PIERCE || k == DEMO || k == BREACH; }
inline bool charges(int k) { return k == CHARGE || k == BREACH || k == PUSHC; }
inline bool onTile(int k) { return k == GRENADE || k == BOMB || k == AREAS || k == TILES; }

static void add(Faction& f, string name, string unit, int cat, int sq, int init, int df, int n, vector<Act> a, vector<Up> up = {}) {
  f.c.push_back({name, unit, (int8_t)cat, (int8_t)sq, (int8_t)init, (int8_t)df, (int8_t)n, a, up});
}
static void threats(Card& c) {
  c.thr.clear(); c.wounds = false; int mv = 0;
  for (auto& a : c.a) if (a.k == MOVE || a.k == SCOUT || a.k == STALK || a.k == EXPLORE) { mv = a.x; break; }
  for (auto& a : c.a) {
    if (moveFirst(a.k)) { for (auto& b : c.a) if (b.k == ATTACK || b.k == MELEE || b.k == FLAME) c.thr.push_back({(int8_t)mv, b.lo, b.hi, b.x, false, true}); }
    else if (a.k >= ATTACK && a.k <= TILES) c.thr.push_back({(int8_t)(charges(a.k) ? 1 : 0), a.lo, a.hi, a.x, ignores(a.k), wounds(a.k)});
  }
  for (auto& t : c.thr) c.wounds |= t.wound;
}
static UnitInfo info(const Card& c) { UnitInfo i; i.name = c.unit; i.cat = c.cat; i.sq = c.sq; i.df = c.df; i.control = c.cat == INF || c.cat == ASLT; i.nosupp = c.cat == HERO; i.dk = c.dk; return i; }
static void finish(Faction& f) {
  f.u.clear();
  for (auto& c : f.c) {
    if (c.unit.empty()) c.u = -1; else { int u = f.unit(c.unit); if (u < 0) { f.u.push_back(info(c)); u = f.u.size() - 1; int n = f.multi.count(c.unit) ? f.multi[c.unit] : 1; f.u[u].grp = u; f.u[u].slots = n; for (int z = 1; z < n; z++) { UnitInfo e = f.u[u]; e.name = c.unit + " #" + std::to_string(z + 1); f.u.push_back(e); } } c.u = u; }
    threats(c);
  }
  f.lm = f.card("Low Morale");
  f.altu = f.u; for (size_t k = 0; k < f.alt.size(); k++) if (f.c[k].u >= 0) { f.alt[k].u = f.c[k].u; threats(f.alt[k]); if (f.alt[k].name != f.c[k].name) f.altu[f.c[k].u] = info(f.alt[k]); }
}
static UnitInfo& U(Faction& f, const char* s) { return f.u[f.unit(s)]; }

static void traits(int i) { Faction& f = F[i]; auto gd = [&](const char* h, std::initializer_list<const char*> l) { UnitInfo& q = f.u[f.unit(h)]; q.guards = true; for (auto n : l) q.gm |= 1 << f.unit(n); };      // who can guard the hero (SUMMARY, point 106)
  auto each = [&](const char* s) -> UnitInfo& { return U(f, s); };
  if (i == SM) { each("Captain").undying = true; gd("Captain", {"Assault Marines", "Tactical Marines", "Terminators"}); each("Dreadnought").nosupp = each("Dreadnought").nopush = true; each("Terminators").nosupp = true; }
  auto all = [&](const char* s, auto fn) { int l = f.unit(s); for (auto& q : f.u) if (q.grp == l) fn(q); };      // every counter of a unit
  if (i == NEC) { each("Ruler").undying = true; gd("Ruler", {"Lychguard"}); each("Wraiths").nosupp = each("Flayed Ones").nosupp = true; }      // Bodyguards of the Ruler: SUMMARY, point 193
  if (i == TYR) { UnitInfo& t = each("Hive Tyrant"); t.undying = t.sgt = true; t.give = 2; t.gsq = A_ | B_ | C_ | NOSQ_; auto sg = [&](const char* s, int r, int q) { UnitInfo& w = each(s); w.sgt = true; w.give = r; w.gsq = q; w.val = 3; }; const int every = A_ | B_ | C_ | NOSQ_; sg("Warriors", 1, every); sg("Zoanthrope", 2, every); sg("Lictor", 2, every);      // Synapse for every squad: point 211
    each("Lictor").stealth = true;
    for (const char* s : {"Termagants", "Hormagaunts", "Hive Guard"}) all(s, [](UnitInfo& q) { q.syn = 1; }); UnitInfo& l = each("Von Ryan's Leapers"); l.syn = 2; l.stealth = true; each("Carnifex").nosupp = each("Carnifex").nopush = true; }
  if (i == AM) { UnitInfo& v = each("Vindicare Assassin"); v.undying = v.stealth = true; for (int q : {A_, B_}) { UnitInfo& c = each(q == A_ ? "Commissar A" : "Commissar B"); c.comm = c.nosupp = c.guards = true; c.give = 1; c.gsq = q; c.val = 3; for (size_t u = 0; u < f.u.size(); u++) { const string& n = f.u[f.u[u].grp].name; if (n == "Guardsmen A" || n == "Guardsmen B" || n == "Kasrkin" || n == "Ogryns") c.gm |= 1 << u; } all(q == A_ ? "Guardsmen A" : "Guardsmen B", [](UnitInfo& g) { g.vox = true; }); }
    each("Sentinels").nosupp = each("Sentinels").nopush = true; }
  { static const std::map<int, vector<const char*>> fly{{SM, {"Assault Marines"}}, {ORK, {"Stormboyz A", "Stormboyz B"}}, {NEC, {"Wraiths"}}, {DRU, {"Reavers", "Scourges"}}, {TAU, {"Commander", "Crisis Battlesuits"}}, {TYR, {"Zoanthrope"}}}; auto it = fly.find(i); if (it != fly.end()) for (auto n : it->second) each(n).flying = true; if (i == CHA) f.altu[f.unit("Exalted")].flying = true; }      // Flying: the author, 31 December 00:37 and 00:41 (the Daemon Prince is the black card of the Exalted)
  if (i == DRU) gd("Archon", {"Kabalites", "Wyches"});
  if (i == TAU) { gd("Commander", {"Crisis Battlesuits", "Fire Warriors A", "Fire Warriors B", "Pathfinders A", "Pathfinders B"}); each("Stealth Team").stealth = true; each("Broadsides").nocover = each("Broadsides").nopush = true; }
  if (i == AEL) { each("Farseer").undying = true; gd("Farseer", {"Guardians A", "Guardians B"}); }      // only Guardians guard the Farseer: SUMMARY, point 192
  if (i == CHA) { each("Berzerkers").nosupp = true; each("Helbrute").nosupp = each("Helbrute").nopush = true; f.altu[f.unit("Berzerkers")].nosupp = f.altu[f.unit("Havocs")].nosupp = true; f.altu[f.unit("Helbrute")] = each("Helbrute");
    auto asc = [&](const char* s, int st, int need) { each(s).st = st; each(s).need = need; }; asc("Cultists A", 0, 2); asc("Cultists B", 0, 2); asc("Berzerkers", 1, 2); asc("Legionaries", 1, 3); asc("Havocs", 2, 3); asc("Exalted", 2, 4); } }
static void loadScen();
static void loadData() { loadScen();
  for (auto& f : F) f = Faction();
  { Faction& f = F[SM]; f.name = "Space Marines"; f.fog = 10; f.rout = true;
    add(f, "Captain", "Captain", HERO, 0, 10, 8, 1, {{INSPIRE,2},{LEAD,1},{PUSHA,3,0,0}}, {{STRAT,0,{SUPPORT,2},4},{WRATH,2,{BOMB,3,2,9},0}});
    add(f, "Lieutenant", "", GENERAL, 0, 9, 0, 1, {{BOLSTER,3},{COMMAND,2},{OATH}}, {{STRAT,1,{COMMAND,3},0},{WRATH,2,{OATH},2}});
    add(f, "Sergeant A", "", SERGEANT, A_, 7, 0, 1, {{BOLSTER,2,0,9,A_},{GUIDE,2,0,9,A_},{INSPIRE,1,0,9,A_}}, {{STRAT,0,{BOLSTER,3,0,9,A_},0}});
    add(f, "Sergeant B", "", SERGEANT, B_, 7, 0, 1, {{BOLSTER,2,0,9,B_},{INSPIRE,1,0,9,B_},{READY,1,0,9,B_}}, {{WRATH,1,{INSPIRE,1,0,9,B_},3}});
    vector<Up> tw = {{WRATH,1,{ATTACK,3},0}}, aw = {{WARP,0,{JUMP,2},0}}, sw = {{WARP,0,{SCOUT,3},0}}, mw = {{WARP,0,{TELEPORT},0}};
    const char* TM = "Tactical Marines"; const char* AM = "Assault Marines"; const char* TE = "Terminators";
    add(f, "Tactical (Assault)", TM, INF, A_, 5, 5, 2, {{MOVE,1},{ATTACK,2},{CONTROL},{ASSAULT}}, tw);
    add(f, "Tactical (Pierce)", TM, INF, A_, 5, 5, 1, {{MOVE,1},{ATTACK,2},{CONTROL},{PIERCE,1,0,1}}, {{WRATH,3,{PIERCE,2,0,1},0}});
    add(f, "Tactical (Inspire)", TM, INF, A_, 5, 5, 1, {{MOVE,1},{ATTACK,2},{CONTROL},{INSPIRE,1,0,9,A_}}, tw);
    add(f, "Tactical (Demo)", TM, INF, A_, 5, 5, 1, {{MOVE,1},{ATTACK,2},{CONTROL},{DEMO,1,0,0}}, tw);
    add(f, "Tactical (Grenade)", TM, INF, A_, 5, 5, 1, {{MOVE,1},{ATTACK,2},{CONTROL},{GRENADE,1,0,0}}, tw);
    add(f, "Assault M. (Charge)", AM, ASLT, B_, 5, 5, 1, {{MOVE,2},{MELEE,3,0,0},{CONTROL},{CHARGE,2,0,0}}, aw);
    add(f, "Assault M. (Assault)", AM, ASLT, B_, 5, 5, 1, {{MOVE,2},{MELEE,3,0,0},{CONTROL},{ASSAULT}}, aw);
    add(f, "Assault M. (Grenade)", AM, ASLT, B_, 5, 5, 1, {{MOVE,2},{MELEE,3,0,0},{CONTROL},{GRENADE,1,0,0}}, aw);
    add(f, "Assault M. (Attack)", AM, ASLT, B_, 5, 5, 1, {{MOVE,2},{MELEE,3,0,0},{CONTROL},{ATTACK,2,0,1}}, aw);
    add(f, "Assault M. (Inspire)", AM, ASLT, B_, 5, 5, 1, {{MOVE,2},{MELEE,3,0,0},{CONTROL},{INSPIRE,1,0,9,B_}}, aw);
    for (int q : {A_, B_}) { string s = q == A_ ? "A" : "B";
      add(f, "Scouts " + s, "Scouts " + s, SCT, q, 6, 5, 2, {{SCOUT,2},{ATTACK,1},{RECON},{CONCEAL}}, sw);
      add(f, "Scouts " + s + " (marksman)", "Scouts " + s, SCT, q, 8, 5, 1, {{SCOUT,2},{ATTACK,2,2,9},{RECON},{CONCEAL}}); }
    add(f, "Devastators", "Devastators", HEAVY, A_, 3, 5, 3, {{MOVE,1},{ATTACK,3},{SUPPRESS,4},{AREAS,3}}, {{WRATH,3,{AREAS,4},0}});
    add(f, "Dreadnought", "Dreadnought", SPECIAL, 0, 2, 7, 3, {{MOVE,1},{CHARGE,3,0,0},{SMOKE},{FLAME,2,0,1}}, {{WRATH,3,{FLAME,3,0,1},0}});
    add(f, "Terminators (Demo)", TE, SPECIAL, 0, 4, 7, 1, {{MOVE,1},{CHARGE,2,0,0},{ATTACK,1,0,1},{DEMO,2,0,0}}, mw);
    add(f, "Terminators (Flame)", TE, SPECIAL, 0, 4, 7, 1, {{MOVE,1},{ATTACK,2},{FLAME,2,0,0},{SUPPRESS,3}}, mw);
    add(f, "Terminators (Command)", TE, SPECIAL, 0, 4, 7, 1, {{MOVE,1},{ATTACK,2},{INSPIRE,1},{COMMAND,2}}, mw);      // Command 2: SUMMARY, point 170
    f.start = {{"Lieutenant",1},{"Sergeant A",1},{"Sergeant B",1},{"?Tactical Marines",1},{"?Assault Marines",1},{"Scouts A",1},{"Scouts B",1},{"FOG",2}};      // 2 Fog of War: the author, 29 December (3 from 28 December until then)
  }
  { Faction& f = F[ORK]; f.name = "Orks"; f.fog = 12;
    add(f, "Warboss", "Warboss", HERO, 0, 8, 6, 4, {{GRENADE,2,0,0},{LEAD,1},{PUSHC,3,0,0}}, {{STRAT,1,{COMMAND,4},0},{WRATH,2,{WAAAGH,2},0}});
    add(f, "Big Boss", "", GENERAL, 0, 7, 0, 1, {{BOLSTER,4},{FORCE,2},{WAAAGH,1}}, {{STRAT,1,{COMMAND,3},0},{WRATH,2,{WAAAGH,2},0}});
    add(f, "Big Boss (Command)", "", GENERAL, 0, 7, 0, 1, {{BOLSTER,4},{COMMAND,2},{WAAAGH,1}}, {{STRAT,1,{COMMAND,3},0},{WRATH,2,{WAAAGH,2},0}});
    add(f, "Nob A", "", SERGEANT, A_, 6, 0, 1, {{BOLSTER,3,0,9,A_},{INSPIRE,1,0,9,A_},{WAAAGH,1}}, {{WRATH,1,{INSPIRE,1,0,9,A_},3}});
    add(f, "Nob B", "", SERGEANT, B_, 6, 0, 1, {{BOLSTER,3,0,9,B_},{INSPIRE,1,0,9,B_},{WAAAGH,1}}, {{WRATH,1,{INSPIRE,1,0,9,B_},3}});
    add(f, "Painboy", "", SERGEANT, 0, 6, 0, 2, {{BOLSTER,1},{JUICE,1},{INSPIRE,1}}, {{WRATH,2,{INSPIRE,2},0}});
    vector<Up> sh = {{WRATH,1,{ATTACK,2},0}}, st = {{WARP,0,{JUMP,2},0}};
    for (int q : {A_, B_}) { string s = q == A_ ? " A" : " B", su = "Shoota Boyz" + s, sb = "Stormboyz" + s, ko = "Kommandos" + s, lo = "Lootas" + s; int8_t Q = q;
      add(f, su, su, INF, q, 4, 4, 2, {{MOVE,1},{ATTACK,2,0,2},{CONTROL}}, {{WRATH,1,{ATTACK,3,0,2},0}});      // Attack 2 within 2 tiles: SUMMARY, points 140 and 151
      add(f, su + " (Waaagh)", su, INF, q, 6, 4, 1, {{MOVE,1},{ATTACK,1},{CONTROL},{WAAAGH,1}}, sh);          // initiative 6 on the cards with WAAAGH!: point 156
      add(f, su + " (Assault)", su, INF, q, 4, 4, 1, {{MOVE,1},{ATTACK,1},{CONTROL},{ASSAULT}}, sh);
      add(f, su + " (Grenade)", su, INF, q, 4, 4, 1, {{MOVE,1},{ATTACK,1},{CONTROL},{GRENADE,1,0,0}}, sh);
      add(f, su + " (Flame)", su, INF, q, 4, 4, 1, {{MOVE,1},{ATTACK,1},{CONTROL},{FLAME,2,0,0}}, sh);
      add(f, sb, sb, ASLT, q, 4, 4, 2, {{MOVE,2},{MELEE,2,0,0},{CONTROL},{CHARGE,2,0,0}}, st);
      add(f, sb + " (Waaagh)", sb, ASLT, q, 6, 4, 1, {{MOVE,2},{MELEE,2,0,0},{CONTROL},{WAAAGH,1}}, st);
      add(f, sb + " (Assault)", sb, ASLT, q, 4, 4, 1, {{MOVE,2},{MELEE,2,0,0},{CONTROL},{ASSAULT}}, st);
      add(f, sb + " (Grenade)", sb, ASLT, q, 4, 4, 1, {{MOVE,2},{MELEE,2,0,0},{CONTROL},{GRENADE,1,0,0}}, st);
      add(f, sb + " (Attack)", sb, ASLT, q, 4, 4, 1, {{MOVE,2},{MELEE,2,0,0},{CONTROL},{ATTACK,1,0,1}}, st);
      add(f, ko + " (Mine)", ko, SCT, q, 5, 4, 2, {{SCOUT,2},{CHARGE,1,0,0},{RECON},{CONCEAL}}, {{WRATH,3,{MINE,2},0}});
      add(f, ko + " (Guide)", ko, SCT, q, 6, 4, 2, {{SCOUT,2},{CHARGE,1,0,0},{RECON},{CONCEAL}}, {{WARP,0,{GUIDE,1,0,9,Q},0}});
      add(f, ko + " (Attack)", ko, SCT, q, 5, 4, 2, {{SCOUT,2},{CHARGE,1,0,0},{RECON},{CONCEAL}}, {{WRATH,1,{ATTACK,1,0,1},0}});
      add(f, lo, lo, HEAVY, q, 3, 4, 4, {{MOVE,1},{ATTACK,2},{SUPPRESS,3},{BOMB,1,2,9}}, {{WRATH,3,{BOMB,2,2,9},0}}); }
    add(f, "Weirdboy", "Weirdboy", SPECIAL, 0, 4, 5, 4, {{TELEPORT},{PIERCE,2,0,2},{GUIDE,1},{WAAAGH,1}}, {{STRAT,0,{SUPPORT,1},0}});
    f.start = {{"Big Boss (Command)",1},{"Nob A",1},{"Nob B",1},{"?Shoota Boyz A",1},{"?Stormboyz B",1},{"?Kommandos A",1},{"?Kommandos B",1},{"FOG",2}};      // 2 Fog of War: the author, 29 December (1 from 28 December until then)
  }
  { Faction& f = F[NEC]; f.name = "Necrons"; f.fog = 8;
    add(f, "Ruler", "Ruler", HERO, 0, 8, 8, 1, {{ATTACK,3,0,2},{COMMAND,2},{TELEPORT}}, {{STRAT,1,{SUPPORT,2},0},{WRATH,0,{PIERCE,3,0,2},0}});
    add(f, "Overlord", "", GENERAL, 0, 7, 0, 1, {{BOLSTER,2},{COMMAND,2}}, {{STRAT,0,{BOLSTER,3},0}});
    add(f, "Cryptek (Guide)", "", SERGEANT, 0, 6, 0, 1, {{BOLSTER,2},{GUIDE,1},{INSPIRE,1}}, {{WARP,1,{GUIDE,2},0}});
    add(f, "Cryptek (Ready)", "", SERGEANT, 0, 6, 0, 1, {{BOLSTER,2},{INSPIRE,1},{READY,1}}, {{STRAT,0,{COMMAND,2},0}});
    add(f, "Deathmarks", "Deathmarks", INF, 0, 3, 6, 4, {{MOVE,1},{ATTACK,2},{CONTROL},{OVERWATCH}}, {{WARP,0,{TELEPORT},0}});
    add(f, "Lychguard", "Lychguard", ASLT, 0, 4, 6, 4, {{MOVE,1},{MELEE,3,0,0},{CONTROL}}, {{WARP,0,{TELEPORT},1}});
    add(f, "Wraiths", "Wraiths", SCT, 0, 5, 6, 4, {{SCOUT,2},{BREACH,2,0,0},{RECON},{CONCEAL}}, {{WARP,0,{STALK,2},1}});
    add(f, "Immortals", "Immortals", HEAVY, 0, 2, 6, 3, {{MOVE,1},{ATTACK,3},{SUPPRESS,4},{PIERCE,1,0,1}}, {{WRATH,3,{PIERCE,2,0,1},0}});
    add(f, "Flayed Ones", "Flayed Ones", SPECIAL, 0, 4, 6, 3, {{STALK,1},{MELEE,2,0,0},{CHARGE,1,0,0},{TILES,2,0,0}}, {{WARP,0,{STALK,2},0}});
    f.start = {{"Overlord",1},{"Cryptek (Guide)",1},{"Cryptek (Ready)",1},{"Deathmarks",2},{"Wraiths",2},{"FOG",2}};
  }
  { Faction& f = F[DRU]; f.name = "Drukhari"; f.fog = 10;
    add(f, "Archon", "Archon", HERO, 0, 10, 5, 2, {{MELEE,3,0,0},{MOVE,2},{REPO}}, {{WRATH,0,{TORMENT},0},{STRAT,2,{SUPPORT,2},0}});
    add(f, "Dracon", "", GENERAL, 0, 9, 0, 1, {{BOLSTER,2},{COMMAND,2},{TORMENT}}, {{STRAT,1,{COMMAND,3},0},{WRATH,2,{PAIN2},0}});
    add(f, "Sybarite", "", SERGEANT, A_, 8, 0, 1, {{BOLSTER,2,0,9,A_},{INSPIRE,1,0,9,A_}}, {{STRAT,0,{BOLSTER,3,0,9,A_},0}});
    add(f, "Hekatrix", "", SERGEANT, B_, 8, 0, 1, {{BOLSTER,2,0,9,B_},{INSPIRE,1,0,9,B_}}, {{WARP,1,{GUIDE,2,0,9,B_},0}});
    add(f, "Haemonculus", "", SERGEANT, 0, 8, 0, 1, {{PRECON},{TORMENT}}, {{WARP,0,{PORTAL},0}});
    add(f, "Succubus", "", SERGEANT, 0, 8, 0, 1, {{INSPIRE,1},{TORMENT}}, {{WRATH,0,{INSPIRE,1},3}});
    vector<Up> ka = {{WRATH,1,{ATTACK,3},0}}, wy = {{WRATH,1,{CHARGE,2,0,0},0}};
    add(f, "Kabalites (Reposition)", "Kabalites", INF, A_, 5, 4, 2, {{MOVE,1},{ATTACK,2},{CONTROL},{REPO}}, ka);
    add(f, "Kabalites (Assault)", "Kabalites", INF, A_, 5, 4, 2, {{MOVE,1},{ATTACK,2},{CONTROL},{ASSAULT}}, ka);
    add(f, "Kabalites (Poison)", "Kabalites", INF, A_, 5, 4, 1, {{MOVE,1},{ATTACK,2},{CONTROL},{PRECON}}, ka);
    add(f, "Kabalites (Inspire)", "Kabalites", INF, A_, 5, 4, 1, {{MOVE,1},{ATTACK,2},{CONTROL},{INSPIRE,1,0,9,A_}}, ka);
    add(f, "Wyches (Reposition)", "Wyches", ASLT, B_, 5, 5, 2, {{MOVE,2},{MELEE,2,0,0},{CONTROL},{REPO}}, wy);
    add(f, "Wyches (Pull)", "Wyches", ASLT, B_, 5, 5, 2, {{MOVE,2},{MELEE,2,0,0},{CONTROL},{PULLA,2,0,1}}, wy);
    add(f, "Wyches (Grenade)", "Wyches", ASLT, B_, 5, 5, 1, {{MOVE,2},{MELEE,2,0,0},{CONTROL},{GRENADE,1,0,0}}, wy);
    add(f, "Wyches (Inspire)", "Wyches", ASLT, B_, 5, 5, 1, {{MOVE,2},{MELEE,2,0,0},{CONTROL},{INSPIRE,1,0,9,B_}}, wy);
    for (int q : {A_, B_}) { string m = q == A_ ? "Mandrakes A" : "Mandrakes B";
      add(f, m + " (Portal)", m, SCT, q, 6, 5, 2, {{SCOUT,2},{MELEE,2,0,0},{PRECON},{CONCEAL}}, {{WARP,0,{PORTAL},0}});
      add(f, m + " (Scout)", m, SCT, q, 6, 5, 1, {{SCOUT,2},{MELEE,2,0,0},{PRECON},{CONCEAL}}, {{WARP,0,{SCOUT,3},0}}); }
    add(f, "Scourges", "Scourges", HEAVY, 0, 3, 4, 4, {{MOVE,2},{ATTACK,2},{SUPPRESS,3},{REPO}}, {{WRATH,2,{SUPPRESS,4},0}});
    add(f, "Reavers", "Reavers", SPECIAL, 0, 7, 5, 3, {{MOVE,3},{CHARGE,2,0,0},{REPO},{DESPOIL}}, {{WRATH,0,{CUT,2},0}});
    f.start = {{"Dracon",1},{"Sybarite",1},{"Hekatrix",1},{"?Kabalites",1},{"?Wyches",1},{"?Mandrakes A",1},{"?Mandrakes B",1},{"FOG",2}};
  }
  { Faction& f = F[TAU]; f.name = "T'au Empire"; f.fog = 10; f.rout = true;
    add(f, "Commander", "Commander", HERO, 0, 9, 5, 2, {{ATTACK,2,0,2},{MOVE,2},{REPO}}, {{WRATH,1,{MARKL,2},0},{STRAT,2,{COMMAND,2},0}});
    add(f, "Ethereal", "", GENERAL, 0, 10, 0, 1, {{BOLSTER,3},{COMMAND,2},{SUPPORT,1}}, {{STRAT,2,{SUPPORT,2},0}});
    for (int q : {A_, B_}) { int8_t Q = q; add(f, q == A_ ? "Fireblade A" : "Fireblade B", "", SERGEANT, q, 7, 0, 1, {{BOLSTER,2,0,9,Q},{GUIDE,1,0,9,Q},{INSPIRE,2,0,9,Q}}, {{WARP,1,{GUIDE,2,0,9,Q},0}}); }
    add(f, "Kroot Shaper", "", SERGEANT, C_, 7, 0, 1, {{BOLSTER,2,0,9,C_},{GUIDE,2,0,9,C_}}, {{WRATH,1,{READY,1,0,9,C_},0}});
    vector<Up> fw = {{WRATH,1,{ATTACK,3},0}}, kr = {{WARP,0,{STALK,2},0}}, pf = {{WARP,0,{SCOUT,3},0}}, cb = {{WARP,0,{JUMP,2},0}};
    for (int q : {A_, B_}) { int8_t Q = q; string s = q == A_ ? " A" : " B", w = "Fire Warriors" + s;
      add(f, w + " (Backstep)", w, INF, q, 4, 4, 2, {{MOVE,1},{ATTACK,2},{CONTROL},{BACKSTEP}}, fw);
      add(f, w + " (Assault)", w, INF, q, 4, 4, 1, {{MOVE,1},{ATTACK,2},{CONTROL},{ASSAULT}}, fw);
      add(f, w + " (Inspire)", w, INF, q, 4, 4, 1, {{MOVE,1},{ATTACK,2},{CONTROL},{INSPIRE,1,0,9,Q}}, fw);
      add(f, w + " (Markerlight)", w, INF, q, 4, 4, 1, {{MOVE,1},{ATTACK,2},{CONTROL},{MARKL,1}}, fw); }
    add(f, "Kroot (Charge)", "Kroot", ASLT, C_, 6, 4, 3, {{MOVE,2},{MELEE,2,0,0},{CONTROL},{CHARGE,2,0,0}}, kr);
    add(f, "Kroot (Assault)", "Kroot", ASLT, C_, 6, 4, 1, {{MOVE,2},{MELEE,2,0,0},{CONTROL},{ASSAULT}}, kr);
    add(f, "Kroot (Attack)", "Kroot", ASLT, C_, 6, 4, 1, {{MOVE,2},{MELEE,2,0,0},{CONTROL},{ATTACK,1,0,1}}, kr);
    add(f, "Kroot (Inspire)", "Kroot", ASLT, C_, 6, 4, 1, {{MOVE,2},{MELEE,2,0,0},{CONTROL},{INSPIRE,1,0,9,C_}}, kr);
    add(f, "Stealth Team", "Stealth Team", INF, A_ | B_, 3, 5, 3, {{STALK,2},{ATTACK,1,0,1},{CONTROL},{MARKL,1}});
    for (int q : {A_, B_}) { string w = q == A_ ? "Pathfinders A" : "Pathfinders B";
      add(f, w, w, SCT, q, 5, 5, 2, {{SCOUT,2},{ATTACK,1},{RECON},{CONCEAL}}, pf);
      add(f, w + " (marksman)", w, SCT, q, 7, 5, 1, {{SCOUT,2},{ATTACK,2,2,9},{RECON},{MARKL,1}}); }
    add(f, "Broadsides", "Broadsides", HEAVY, B_, 2, 6, 3, {{MOVE,1},{PUSHA,3},{SUPPRESS,4},{OVERWATCH}}, {{WRATH,1,{BOMB,2,0,3},0}});
    const char* CB = "Crisis Battlesuits";
    add(f, "Crisis (Suppress)", CB, SPECIAL, A_, 4, 6, 1, {{MOVE,2},{ATTACK,2,0,2},{SUPPRESS,3},{REPO}}, cb);
    add(f, "Crisis (Flame)", CB, SPECIAL, A_, 4, 6, 1, {{MOVE,2},{ATTACK,2,0,2},{FLAME,2,0,0},{ASSAULT}}, cb);
    add(f, "Crisis (Pierce)", CB, SPECIAL, A_, 4, 6, 1, {{MOVE,2},{ATTACK,2,0,2},{PIERCE,2,0,1},{SMOKE}}, cb);
    // The author keeps the Kroot out of the starting deck; the rest is the deck proposed on 27 December
    f.start = {{"Ethereal",1},{"Fireblade A",1},{"Fireblade B",1},{"Fire Warriors A (Markerlight)",1},{"?Fire Warriors B",1},{"Pathfinders A",1},{"Pathfinders B",1},{"FOG",2}};
  }
  { Faction& f = F[CHA]; f.name = "Chaos"; f.fog = 10; f.rout = true; vector<Up> two = {{WRATH,-1,{SKIP},5}};
    // each card is followed by its black card, if it has one
    auto black = [&](string name, string unit, int init, int df, vector<Act> a, vector<Up> up) { f.alt.resize(f.c.size()); f.alt.back() = f.c.back(); Card& c = f.alt.back(); c.name = name; c.unit = unit; c.init = init; c.df = df; c.a = a; c.up = up; };
    add(f, "Exalted", "Exalted", HERO, 0, 9, 7, 2, {{CHARGE,3,0,0},{PACT},{MOVE,2}}, {{WRATH,0,{BREACH,3,0,0},0},{STRAT,2,{COMMAND,2},0}});
    black("Daemon Prince", "Daemon Prince", 10, 8, {{BREACH,3,0,0},{COMMAND,3},{JUMP,2}}, {{WRATH,0,{BOMB,3,0,2},0},{STRAT,1,{SUPPORT,2},0}});
    add(f, "Chaos Lord", "", GENERAL, 0, 8, 0, 1, {{BOLSTER,3},{COMMAND,2},{PACT}}, {{STRAT,1,{COMMAND,3},0},{WRATH,2,{PACT},6}});
    add(f, "Dark Apostle", "", SERGEANT, 0, 7, 0, 1, {{BOLSTER,2},{PACT},{INSPIRE,1}}, {{WRATH,2,{INSPIRE,2},0}});
    for (int q : {A_, B_}) { int8_t Q = q; add(f, q == A_ ? "Champion A" : "Champion B", "", SERGEANT, q, 7, 0, 1, {{BOLSTER,2,0,9,Q},{INSPIRE,1,0,9,Q}}, {{STRAT,0,{COMMAND,1},0}}); }
    const char* L = "Legionaries"; const char* H = "Chosen";
    add(f, "Legionaries (Assault)", L, INF, A_, 4, 5, 2, {{MOVE,1},{ATTACK,2},{CONTROL},{ASSAULT}}, {{WRATH,1,{ATTACK,3},0}});
    black("Chosen (Assault)", H, 5, 5, {{MOVE,1},{ATTACK,3},{CONTROL},{ASSAULT}}, two);
    add(f, "Legionaries (Pierce)", L, INF, A_, 4, 5, 1, {{MOVE,1},{ATTACK,2},{CONTROL},{PIERCE,1,0,1}}, {{WRATH,3,{PIERCE,2,0,1},0}});
    black("Chosen (Pierce)", H, 5, 5, {{MOVE,1},{ATTACK,2},{CONTROL},{PIERCE,2,0,1}}, two);
    add(f, "Legionaries (Grenade)", L, INF, A_, 4, 5, 1, {{MOVE,1},{ATTACK,2},{CONTROL},{GRENADE,1,0,0}}, {{WRATH,3,{GRENADE,2,0,0},0}});
    black("Chosen (Grenade)", H, 5, 5, {{MOVE,1},{ATTACK,2},{CONTROL},{GRENADE,2,0,0}}, two);
    add(f, "Legionaries (Flame)", L, INF, A_, 4, 5, 1, {{MOVE,1},{ATTACK,2},{CONTROL},{FLAME,2,0,0}}, {{WRATH,3,{FLAME,3,0,0},0}});
    black("Chosen (Flame)", H, 5, 5, {{MOVE,1},{ATTACK,2},{CONTROL},{FLAME,3,0,0}}, two);
    add(f, "Legionaries (Dark Pact)", L, INF, A_, 4, 5, 1, {{MOVE,1},{ATTACK,2},{CONTROL},{PACT}}, {{WRATH,1,{ATTACK,3},0}});
    black("Chosen (Dark Pact)", H, 5, 5, {{MOVE,1},{ATTACK,3},{CONTROL},{PACT}}, two);
    const char* B = "Berzerkers"; const char* E = "Eightbound";
    add(f, "Berzerkers (Charge)", B, ASLT, B_, 4, 5, 2, {{MOVE,2},{MELEE,3,0,0},{CONTROL},{CHARGE,2,0,0}}, {{WRATH,3,{CHARGE,3,0,0},0}});
    black("Eightbound (Charge)", E, 5, 5, {{MOVE,2},{MELEE,3,0,0},{CONTROL},{CHARGE,3,0,0}}, {{WRATH,3,{PUSHC,3,0,0},0}});
    add(f, "Berzerkers (Attack)", B, ASLT, B_, 4, 5, 1, {{MOVE,2},{MELEE,3,0,0},{CONTROL},{ATTACK,1,0,1}}, {{WRATH,3,{PIERCE,1,0,1},0}});
    black("Eightbound (Pierce)", E, 5, 5, {{MOVE,2},{MELEE,3,0,0},{CONTROL},{PIERCE,1,0,1}}, {{WARP,0,{JUMP,2},0}});
    add(f, "Berzerkers (Push)", B, ASLT, B_, 4, 5, 1, {{MOVE,2},{MELEE,3,0,0},{CONTROL},{PUSHA,2,0,0}}, {{WRATH,1,{CHARGE,3,0,0},0}});
    black("Eightbound (Demo)", E, 5, 5, {{MOVE,2},{MELEE,3,0,0},{CONTROL},{DEMO,2,0,0}}, {{WRATH,3,{BREACH,2,0,0},0}});
    add(f, "Berzerkers (Inspire)", B, ASLT, B_, 4, 5, 1, {{MOVE,2},{MELEE,3,0,0},{CONTROL},{INSPIRE,1,0,9,B_}}, {{WRATH,3,{INSPIRE,1},0}});
    black("Eightbound (Inspire)", E, 5, 5, {{MOVE,2},{MELEE,3,0,0},{CONTROL},{INSPIRE,1}}, {{WARP,0,{JUMP,2},0}});
    for (int q : {A_, B_}) { string s = q == A_ ? " A" : " B", c = "Cultists" + s, a = "Accursed Cultists" + s;
      add(f, c + " (Conceal)", c, SCT, q, 5, 4, 3, {{SCOUT,2},{ATTACK,1},{RECON},{CONCEAL}}, {{WARP,0,{STALK,2},0}});
      black(a + " (Conceal)", a, 6, 4, {{SCOUT,3},{ATTACK,2},{RECON},{CONCEAL}}, two);
      add(f, c + " (Dark Pact)", c, SCT, q, 5, 4, 2, {{SCOUT,2},{ATTACK,1},{RECON},{PACT}}, two);
      black(a + " (Dark Pact)", a, 6, 4, {{SCOUT,3},{ATTACK,2},{RECON},{PACT}}, two); }
    const char* V = "Havocs"; const char* O = "Obliterators"; vector<Up> v1 = {{WRATH,3,{PIERCE,2,0,2},0}}, v2 = {{WRATH,3,{FLAME,2,0,1},0}}, v3 = {{WRATH,3,{BOMB,2,2,9},0}};
    add(f, "Havocs (Pierce)", V, HEAVY, 0, 3, 5, 1, {{MOVE,1},{ATTACK,3},{DEMO,2,0,0},{PIERCE,1,0,2}}, v1);
    black("Obliterators (Pierce)", O, 4, 6, {{TELEPORT},{ATTACK,3},{DEMO,2,0,0},{PIERCE,1,0,2}}, v1);
    add(f, "Havocs (Area Suppress)", V, HEAVY, 0, 3, 5, 1, {{MOVE,1},{ATTACK,3},{SUPPRESS,4},{AREAS,3}}, v2);
    black("Obliterators (Area Suppress)", O, 4, 6, {{TELEPORT},{ATTACK,3},{SUPPRESS,4},{AREAS,3}}, v2);
    add(f, "Havocs (Bomb)", V, HEAVY, 0, 3, 5, 1, {{MOVE,1},{ATTACK,3},{SUPPRESS,4},{BOMB,1,2,9}}, v3);
    black("Obliterators (Bomb)", O, 4, 6, {{TELEPORT},{ATTACK,3},{SUPPRESS,4},{BOMB,1,2,9}}, v3);
    add(f, "Helbrute", "Helbrute", SPECIAL, 0, 2, 7, 3, {{MOVE,1},{CHARGE,3,0,0},{SUPPRESS,3,0,2},{ATTACK,2}}, {{WRATH,3,{FLAME,2,0,2},0}});
    f.start = {{"Chaos Lord",1},{"Champion A",1},{"Champion B",1},{"?Legionaries",1},{"?Berzerkers",1},{"Cultists A (Conceal)",1},{"Cultists B (Conceal)",1},{"FOG",2}};
  }
  { Faction& f = F[AEL]; f.name = "Aeldari"; f.fog = 10; f.rout = true;
    add(f, "Farseer", "Farseer", HERO, 0, 10, 5, 1, {{PIERCE,2,0,2},{GUIDE,2},{LEAD,2}}, {{STRAT,1,{FORESEE,2},0},{WARP,2,{PORTAL},0}});      // Lead 2 in the place of Move 2: SUMMARY, point 192
    add(f, "Autarch", "", GENERAL, 0, 10, 0, 1, {{BOLSTER,3},{COMMAND,2},{GUIDE,2}}, {{STRAT,0,{BOLSTER,4},0},{WARP,2,{GUIDE,3},0}});
    add(f, "Wayseer", "", SERGEANT, 0, 9, 0, 1, {{GUIDE,1},{PORTAL},{SUPPORT,1}}, {{WARP,1,{PORTAL,2},0}});
    for (int q : {A_, B_}) { int8_t Q = q; add(f, q == A_ ? "Warlock A" : "Warlock B", "", SERGEANT, q, 8, 0, 1, {{BOLSTER,2,0,9,Q},{CONCEAL},{INSPIRE,2,0,9,Q}}, {{WARP,1,{CONCEAL,2},0}}); }      // squads of 30 December: Warlocks A and B with the Guardians, the Exarch with squad C
    add(f, "Exarch", "", SERGEANT, C_, 8, 0, 1, {{BOLSTER,2,0,9,C_},{READY,1,0,9,C_},{INSPIRE,2,0,9,C_}}, {{WRATH,2,{INSPIRE,2,0,9,C_},8}});
    const char* H = "Howling Banshees"; vector<Up> ga = {{WRATH,1,{ATTACK,3,0,2},0}}, ba = {{WARP,0,{MOVE,3},0}}, ra = {{WARP,0,{SCOUT,3},0}}, sp = {{WARP,1,{REPO},0}}, ww = {{WARP,0,{RECON},0}}, pi = {{WRATH,3,{PIERCE,2,0,2},0}};
    for (int q : {A_, B_}) { int8_t Q = q; string G = q == A_ ? "Guardians A" : "Guardians B";
      add(f, G + " (Assault)", G, INF, q, 6, 4, 2, {{MOVE,2},{ATTACK,2,0,2},{CONTROL},{ASSAULT}}, ga);
      add(f, G + " (Backstep)", G, INF, q, 6, 4, 2, {{MOVE,2},{ATTACK,2,0,2},{CONTROL},{BACKSTEP}}, ga);
      add(f, G + " (Grenade)", G, INF, q, 6, 4, 1, {{MOVE,2},{ATTACK,2,0,2},{CONTROL},{GRENADE,1,0,0}}, ga);
      add(f, G + " (Pierce)", G, INF, q, 6, 4, 1, {{MOVE,2},{ATTACK,2,0,2},{CONTROL},{PIERCE,1,0,2}}, pi);
      add(f, G + " (Inspire)", G, INF, q, 6, 4, 1, {{MOVE,2},{ATTACK,2,0,2},{CONTROL},{INSPIRE,1,0,9,Q}}, ga); }
    add(f, "Banshees (Charge)", H, ASLT, C_, 6, 4, 2, {{MOVE,2},{MELEE,3,0,0},{CONTROL},{CHARGE,2,0,0}}, ba);
    add(f, "Banshees (Suppress)", H, ASLT, C_, 6, 4, 2, {{MOVE,2},{MELEE,3,0,0},{CONTROL},{TILES,2,0,0}}, ba);
    add(f, "Banshees (Assault)", H, ASLT, C_, 6, 4, 1, {{MOVE,2},{MELEE,3,0,0},{CONTROL},{ASSAULT}}, ba);
    add(f, "Banshees (Inspire)", H, ASLT, C_, 6, 4, 1, {{MOVE,2},{MELEE,3,0,0},{CONTROL},{INSPIRE,1,0,9,C_}}, ba);
    for (int q : {A_, B_}) { string m = q == A_ ? "Rangers A" : "Rangers B";
      add(f, m + " (Recon)", m, SCT, q, 7, 5, 1, {{SCOUT,2},{ATTACK,1},{RECON},{PORTAL}}, ra);
      add(f, m + " (Conceal)", m, SCT, q, 7, 5, 1, {{SCOUT,2},{ATTACK,1},{PORTAL},{CONCEAL}}, ra);
      add(f, m + " (marksman)", m, SCT, q, 8, 5, 1, {{SCOUT,2},{ATTACK,2,2,9},{RECON},{CONCEAL}}); }
    add(f, "Dark Reapers (Overwatch)", "Dark Reapers", HEAVY, C_, 4, 5, 3, {{MOVE,1},{ATTACK,3},{SUPPRESS,3},{OVERWATCH}}, {{WRATH,2,{AREAS,3},0}});
    add(f, "Dark Reapers (Pierce)", "Dark Reapers", HEAVY, C_, 4, 5, 2, {{MOVE,1},{ATTACK,3},{SUPPRESS,3},{PIERCE,1,0,2}}, pi);
    add(f, "Warp Spiders (Suppress)", "Warp Spiders", SPECIAL, C_, 6, 5, 3, {{TELEPORT},{ATTACK,2,0,1},{SUPPRESS,3,0,1}}, sp);
    add(f, "Warp Spiders (Melee)", "Warp Spiders", SPECIAL, C_, 6, 5, 2, {{TELEPORT},{ATTACK,2,0,1},{MELEE,2,0,0}}, sp);
    add(f, "War Walkers (Pierce)", "War Walkers", SPECIAL, 0, 5, 6, 2, {{MOVE,2},{ATTACK,2},{SUPPRESS,3},{PIERCE,1,0,2}}, pi);
    add(f, "War Walkers (Area Suppress)", "War Walkers", SPECIAL, 0, 5, 6, 2, {{MOVE,2},{ATTACK,2},{SUPPRESS,3},{AREAS,2}}, ww);
    add(f, "War Walkers (Backstep)", "War Walkers", SPECIAL, 0, 5, 6, 1, {{MOVE,2},{ATTACK,2},{SUPPRESS,3},{BACKSTEP}}, ww);
    f.start = {{"Autarch",1},{"Warlock A",1},{"Warlock B",1},{"Wayseer",1},{"?Guardians A",1},{"?Guardians B",1},{"Rangers A (Recon)",1},{"Rangers B (Conceal)",1},{"FOG",2}};
  }
  { Faction& f = F[TYR]; f.name = "Tyranids"; f.fog = 10; f.rout = true; f.two = true; f.multi = {{"Termagants", 3}, {"Hormagaunts", 3}};
    // Synapse deck: the general, the hero and the three sergeants with a counter
    add(f, "Hive Mind", "", GENERAL, 0, 10, 0, 1, {{BOLSTER,4},{COMMAND,3},{RELAY,2}}, {{WARP,1,{SURGE},0},{STRAT,2,{SUPPORT,2},0}});      // point 211
    add(f, "Hive Tyrant", "Hive Tyrant", HERO, 0, 9, 8, 1, {{BREACH,3,0,0},{INSPIRE,2},{LEAD,2}}, {{WARP,2,{GUIDE,3},0},{STRAT,1,{COMMAND,2},0}});
    add(f, "Warriors (Bolster)", "Warriors", SERGEANT, A_, 8, 6, 1, {{BOLSTER,3,0,9,A_},{LEAD,1},{SPAWN,1,0,9,A_}}, {{WARP,1,{LEAD,2},0}});
    add(f, "Warriors (Inspire)", "Warriors", SERGEANT, A_, 8, 6, 1, {{INSPIRE,2,0,9,A_},{LEAD,1},{MELEE,3,0,0}}, {{WRATH,2,{CHARGE,3,0,0},0}});
    add(f, "Warriors (Attack)", "Warriors", SERGEANT, A_, 8, 6, 1, {{ATTACK,2,0,2},{LEAD,1},{SPAWN,1,0,9,A_}}, {{STRAT,2,{SUPPORT,1,0,9,A_},0}});
    add(f, "Zoanthrope (Bolster)", "Zoanthrope", SERGEANT, B_, 8, 6, 1, {{BOLSTER,3,0,9,B_},{MOVE,1},{PIERCE,2,0,2}}, {{WARP,1,{GUIDE,3,0,9,B_},0}});
    add(f, "Zoanthrope (Inspire)", "Zoanthrope", SERGEANT, B_, 8, 6, 1, {{GUIDE,3,0,9,B_},{INSPIRE,2,0,9,B_},{SPAWN,1,0,9,B_}}, {{WRATH,1,{INSPIRE,2,0,9,B_},9}});
    add(f, "Zoanthrope (Suppress)", "Zoanthrope", SERGEANT, B_, 8, 6, 1, {{MOVE,1},{SPAWN,1,0,9,B_},{TILES,3,0,0}}, {{STRAT,1,{SUPPORT,1,0,9,B_},0}});
    add(f, "Lictor (Inspire)", "Lictor", SERGEANT, C_, 8, 6, 1, {{BOLSTER,2,0,9,C_},{INSPIRE,1,0,9,C_},{MELEE,3,0,0}}, {{WARP,2,{STALK,2},0}});
    add(f, "Lictor (Guide)", "Lictor", SERGEANT, C_, 8, 6, 1, {{STALK,2},{GUIDE,2,0,9,C_},{PULLA,2,0,1}}, {{WRATH,1,{INSPIRE,1,0,9,C_},0}});
    add(f, "Lictor (Bolster)", "Lictor", SERGEANT, C_, 8, 6, 1, {{STALK,2},{BOLSTER,2,0,9,C_},{PULLA,2,0,1}}, {{WARP,0,{RECON},0}});
    for (auto& c : f.c) c.dk = 1;
    // Swarm deck
    vector<Up> tw = {{WRATH,1,{ATTACK,2,0,1},0}}, hw = {{WRATH,1,{CHARGE,2,0,0},0}}, lw = {{WARP,0,{SCOUT,3},0}}; const char* T = "Termagants"; const char* H = "Hormagaunts"; const char* L = "Von Ryan's Leapers";
    add(f, "Termagants (Spawn)", T, INF, A_, 3, 3, 3, {{MOVE,1},{ATTACK,1,0,1},{CONTROL},{SPAWN,1,0,9,A_}}, tw);
    add(f, "Termagants (Group Move)", T, INF, A_, 3, 3, 3, {{MOVE,1},{ATTACK,1,0,1},{CONTROL},{GMOVE,1}}, tw);
    add(f, "Termagants (Assault)", T, INF, A_, 3, 3, 3, {{MOVE,1},{ATTACK,1,0,1},{CONTROL},{ASSAULT}}, tw);
    add(f, "Termagants (Backstep)", T, INF, A_, 3, 3, 3, {{MOVE,1},{ATTACK,1,0,1},{CONTROL},{BACKSTEP}}, tw);
    add(f, "Hormagaunts (Spawn)", H, ASLT, B_, 4, 3, 3, {{MOVE,2},{CHARGE,1,0,0},{CONTROL},{SPAWN,1,0,9,B_}}, hw);
    add(f, "Hormagaunts (Assault)", H, ASLT, B_, 4, 3, 3, {{MOVE,2},{MELEE,1,0,0},{CONTROL},{ASSAULT}}, {{WRATH,1,{MELEE,2,0,0},0}});
    add(f, "Hormagaunts (Suppress)", H, ASLT, B_, 4, 3, 3, {{MOVE,2},{CHARGE,1,0,0},{CONTROL},{TILES,2,0,0}}, hw);
    add(f, "Hormagaunts (Group Move)", H, ASLT, B_, 4, 3, 3, {{MOVE,2},{CHARGE,1,0,0},{CONTROL},{GMOVE,1}}, hw);
    add(f, "Leapers (Charge)", L, SCT, C_, 5, 4, 4, {{SCOUT,2},{CHARGE,2,0,0},{RECON},{CONCEAL}}, lw);
    add(f, "Leapers (Breach)", L, SCT, C_, 5, 4, 4, {{SCOUT,2},{BREACH,2,0,0},{RECON},{CONCEAL}}, lw);
    add(f, "Hive Guard (Area Suppress)", "Hive Guard", HEAVY, 0, 2, 6, 3, {{MOVE,1},{ATTACK,2},{SUPPRESS,3},{AREAS,2}}, {{WRATH,3,{AREAS,3},0}});
    add(f, "Hive Guard (Pierce)", "Hive Guard", HEAVY, 0, 2, 6, 2, {{MOVE,1},{ATTACK,2},{SUPPRESS,3},{PIERCE,1,0,2}}, {{WRATH,3,{PIERCE,2,0,2},0}});
    add(f, "Carnifex (Breach)", "Carnifex", SPECIAL, 0, 2, 7, 2, {{MOVE,1},{BREACH,3,0,0},{TILES,3,0,0},{DEMO,2,0,0}}, {{WARP,0,{MOVE,2},0}});
    add(f, "Carnifex (Bomb)", "Carnifex", SPECIAL, 0, 2, 7, 2, {{MOVE,1},{ATTACK,3,0,2},{CHARGE,2,0,0},{BOMB,2,0,2}}, {{WRATH,3,{BOMB,3,0,2},0}});
    add(f, "Low Morale", "", LOWM, 0, 0, 0, 1, {});      // Lost Synapse, in the troop deck: point 215
    // manual, Setup: the Lictor and the Hive Tyrant start in the supply
    f.start = {{"Hive Mind",1},{"Warriors (Bolster)",1},{"Zoanthrope (Bolster)",1},{"?Termagants",3},{"?Hormagaunts",3},{"?Von Ryan's Leapers",2},{"FOG",2}};
  }
  { Faction& f = F[AM]; f.name = "Astra Militarum"; f.fog = 10; f.rout = true; f.two = true; f.multi = {{"Guardsmen A", 2}, {"Guardsmen B", 2}};
    // Command deck
    add(f, "Lord Commander", "", GENERAL, 0, 10, 0, 1, {{BOLSTER,4},{COMMAND,2},{RELAY,2}}, {{WRATH,1,{ORDER,4},0},{STRAT,2,{SUPPORT,2},0}});      // Command 2: SUMMARY, point 218
    add(f, "Vindicare Assassin", "Vindicare Assassin", HERO, 0, 9, 6, 1, {{STALK,2},{ATTACK,3,2,9},{REPO}}, {{WARP,0,{STALK,3},0},{WRATH,2,{BACKSTEP},0}});
    for (int q : {A_, B_}) { int8_t Q = q; string s = q == A_ ? "Commissar A" : "Commissar B";
      add(f, s + " (Muster)", s, SERGEANT, q, 7, 5, 1, {{MUSTER,3,0,9,Q},{ORDER,2,0,9,Q},{LEAD,1}}, {{WRATH,1,{READY,2,0,9,Q},0}});
      add(f, s + " (Force)", s, SERGEANT, q, 7, 5, 1, {{FORCE,2,0,9,Q},{READY,2,0,9,Q},{LEAD,1}}, {{STRAT,0,{MUSTER,2,0,9,Q},0}}); }
    add(f, "Kasrkin Sergeant (Command)", "", SERGEANT, C_, 7, 0, 1, {{BOLSTER,2,0,9,C_},{COMMAND,2}}, {{WRATH,1,{READY,1,0,9,C_},0}});
    add(f, "Kasrkin Sergeant (Force)", "", SERGEANT, C_, 7, 0, 1, {{FORCE,1,0,9,C_},{SUPPORT,1}}, {{STRAT,0,{BOLSTER,2,0,9,C_},0}});
    add(f, "Primaris Psyker", "", SERGEANT, 0, 8, 0, 1, {{FORCE,2},{INSPIRE,1},{READY,1}}, {{WARP,1,{GUIDE,2},0}});
    for (auto& c : f.c) c.dk = 1;
    // Troops deck
    vector<Up> gw = {{WRATH,1,{ATTACK,2},0}}; vector<Act> gb = {{MOVE,1},{ATTACK,1},{CONTROL}}; auto with = [&](Act a) { vector<Act> v = gb; v.push_back(a); return v; };
    for (int q : {A_, B_}) { int8_t Q = q; string g = q == A_ ? "Guardsmen A" : "Guardsmen B";
      add(f, g + " (Trench)", g, INF, q, 3, 3, 2, with({TRENCH}));
      add(f, g + " (Smoke)", g, INF, q, 3, 3, 1, with({SMOKE}), {{WRATH,1,{MELEE,2,0,0},0}});
      add(f, g + " (Suppress)", g, INF, q, 3, 3, 1, with({SUPPRESS,2}), {{WRATH,3,{SUPPRESS,3},0}});
      add(f, g + " (Grenade)", g, INF, q, 3, 3, 1, with({GRENADE,1,0,0}), gw);
      add(f, g + " (Assault)", g, INF, q, 3, 3, 2, with({ASSAULT}), gw);
      add(f, g + " (Inspire)", g, INF, q, 3, 3, 1, with({INSPIRE,1,0,9,Q}), {{WARP,0,{ORDER,1,0,9,Q},0}}); }
    const char* KA = "Kasrkin";
    add(f, "Kasrkin (Assault)", KA, INF, C_, 5, 4, 1, {{MOVE,1},{ATTACK,2},{CONTROL},{ASSAULT}}, {{WRATH,1,{ATTACK,3},0}});
    add(f, "Kasrkin (Inspire)", KA, INF, C_, 5, 4, 1, {{MOVE,1},{ATTACK,2},{CONTROL},{INSPIRE,1,0,9,C_}}, {{STRAT,3,{COMMAND,2},0}});
    add(f, "Kasrkin (Pierce)", KA, INF, C_, 5, 4, 1, {{MOVE,1},{ATTACK,2},{CONTROL},{PIERCE,1,0,1}}, {{WRATH,3,{PIERCE,2,0,1},0}});
    add(f, "Kasrkin (Melee)", KA, INF, C_, 5, 4, 1, {{MOVE,1},{MELEE,3,0,0},{CONTROL},{ATTACK,1,0,1}}, {{WRATH,3,{CHARGE,2,0,0},0}});
    add(f, "Kasrkin (Flame)", KA, INF, C_, 5, 4, 1, {{TRENCH},{ATTACK,2},{CONTROL},{FLAME,2,0,0}}, {{WARP,0,{MOVE,1},0}});      // Trench: point 218
    add(f, "Ogryns", "Ogryns", SPECIAL, A_ | B_, 4, 5, 3, {{MOVE,1},{CHARGE,2,0,0},{MELEE,3,0,0},{DEMO,1,0,0}}, {{WRATH,3,{DEMO,2,0,0},0}});
    add(f, "Sentinels (Guide)", "Sentinels", SCT, A_ | B_, 6, 6, 2, {{EXPLORE,2},{ATTACK,1},{GUIDE,1},{CONCEAL}}, {{WARP,2,{GUIDE,2},0}});
    add(f, "Sentinels (Explore)", "Sentinels", SCT, A_ | B_, 6, 6, 2, {{SCOUT,2},{ATTACK,1},{RECON},{CONCEAL}}, {{WARP,0,{EXPLORE,2},0}});
    add(f, "Sentinels (Pierce)", "Sentinels", SCT, A_ | B_, 6, 6, 2, {{SCOUT,2},{ATTACK,1},{RECON},{CONCEAL}}, {{WRATH,1,{PIERCE,1,0,1},0}});
    { int q = A_ | B_; string h = "Heavy Weapons";
      add(f, h, h, HEAVY, q, 2, 4, 2, {{MOVE,1},{ATTACK,3},{AREAS,3},{PUSHA,2}}, {{WRATH,1,{BOMB,3},0}});
      add(f, h + " (Trench)", h, HEAVY, q, 2, 4, 2, {{TRENCH},{ATTACK,3},{AREAS,3},{PUSHA,2}}, {{WARP,0,{MOVE,1},0}}); }
    add(f, "Low Morale", "", LOWM, 0, 0, 0, 1, {}); f.c.back().dk = 1;
    // manual, Setup: the two Commissars with Muster, 2 Sentinels with Explore on Warp
    f.start = {{"Lord Commander",1},{"Commissar A (Muster)",1},{"Commissar B (Muster)",1},{"?Guardsmen A",2},{"?Guardsmen B",2},{"Sentinels (Explore)",2},{"FOG",2}};
  }
  for (int i = 0; i < NFAC; i++) add(F[i], "FOG", "", FOGCAT, 0, i == DRU || i == AEL ? 0 : 1, 0, F[i].fog, {});
  { auto& f = F[CHA]; f.alt.resize(f.c.size()); for (size_t k = 0; k < f.c.size(); k++) if (f.alt[k].name.empty()) f.alt[k] = f.c[k]; }
  for (int i = 0; i < NFAC; i++) { finish(F[i]); traits(i); }
}

// kind 0 capture, 1 defend by points (old), 2 deathmatch (old), 3 attack and defend with a round limit
struct Scen { const char* name; int kind, target; int goal[2] = {0, 0}; vector<vector<std::pair<int, int>>> lines; vector<int> off; bool square; vector<string> dep[2], scouted[2], control[2]; bool cols = false, routEnds = false; string beaconAt; int startInit = -1, limit = 0; int side[2] = {0, 0}; bool gen = false, drop = false; int dropT[19];      // gen: a routed unit may go to any tile that is not closer to the enemy deployment
  int force[2] = {0, 0}; bool v2 = false;
  // Scenario book v2 as read on 30 December at 23:45. v3: its rules. kind 0 points on the map, 2 Deathmatch, 3 Hold with a score, 5 Supremacy, 6 Evacuation, 7 Strikes
  bool v3 = false, lock = false, rwin[2] = {true, true}; uint32_t hills = 0, xx = 0; string fwd[2][2], padAt; int pad = -1, sct[2][2], naf[32], adf[32][6];      // lock: a relic taken stays taken; rwin: this side wins by a Full Rout of the enemy; xx: impassable tiles; fwd: where the scouts of squads A and B start; adf: neighbours for a Jump, impassable tiles too
  int n = 0, line[32], pos[32], cover[32], pts[32], na[32], ad[32][6], d[32][32], ed[32][32], deploy[2][2], beacon = -1; uint32_t sc[2] = {0, 0}, ct[2] = {0, 0}, nearby[32] = {0}; string nm[32];
  int at(const string& s) const { for (int i = 0; i < n; i++) if (nm[i] == s) return i; fprintf(stderr, "bad tile %s\n", s.c_str()); exit(1); }
  void build() { n = 0; hills = xx = 0; for (size_t r = 0; r < lines.size(); r++) for (size_t c = 0, nn = 0; c < lines[r].size(); c++) { const int raw = lines[r][c].first; if (raw == -9) continue; if (raw == -1) xx |= 1u << n; if (raw >= 10) hills |= 1u << n; line[n] = r; pos[n] = off[r] + 2 * c; cover[n] = raw < 0 ? 0 : raw % 10; pts[n] = lines[r][c].second; nm[n] = cols ? string(1, 'A' + r) + std::to_string(++nn) : string(1, 'A' + c) + std::to_string(r + 1); n++; }
    int e = 0; for (int a = 0; a < n; a++) { na[a] = naf[a] = 0; for (int b = 0; b < n; b++) { d[a][b] = a == b ? 0 : 99; ed[a][b] = -1; } }
    for (int a = 0; a < n; a++) for (int b = 0; b < n; b++) { int dl = std::abs(line[a] - line[b]), dp = std::abs(pos[a] - pos[b]); if ((dl == 0 && dp == 2) || (dl == 1 && (square ? dp == 0 : dp == 1))) { adf[a][naf[a]++] = b; d[a][b] = 1; if (((xx >> a) | (xx >> b)) & 1) continue; ad[a][na[a]++] = b; if (a < b) ed[a][b] = ed[b][a] = e++; } }
    for (int k = 0; k < n; k++) for (int a = 0; a < n; a++) for (int b = 0; b < n; b++) d[a][b] = std::min(d[a][b], d[a][k] + d[k][b]);
    for (int a = 0; a < n; a++) { nearby[a] = 0; for (int b = 0; b < n; b++) if (d[a][b] <= 1 && !((xx >> b) & 1)) nearby[a] |= 1u << b; }
    for (int i = 0; i < 2; i++) { deploy[i][0] = at(dep[i][0]); deploy[i][1] = dep[i].size() > 1 ? at(dep[i][1]) : deploy[i][0]; for (auto& s : scouted[i]) sc[i] |= 1u << at(s); for (auto& s : control[i]) ct[i] |= 1u << at(s); side[i] = line[deploy[i][0]]; } if (!beaconAt.empty()) beacon = at(beaconAt); if (!padAt.empty()) pad = at(padAt); for (int i = 0; i < 2; i++) for (int q = 0; q < 2; q++) sct[i][q] = fwd[i][q].empty() ? deploy[i][q] : at(fwd[i][q]); } };
static vector<Scen> SC;
// Force packages of the scenario book v2 (copied from sim40k_v2): 1 Line (+1 infantry, +1 assault infantry), 2 Fire support (+1 heavy weapons), 3 both
static vector<string> forceCards(int f, int pack) { static const char* INFA[] = {"?Tactical Marines", "?Shoota Boyz A", "Deathmarks", "?Kabalites", "?Fire Warriors A", "?Legionaries", "?Guardians A", "?Termagants", "?Guardsmen A"};
  static const char* ASL[] = {"?Assault Marines", "?Stormboyz B", "Lychguard", "?Wyches", "?Fire Warriors B", "?Berzerkers", "?Howling Banshees", "?Hormagaunts", "?Guardsmen B"};
  static const char* HVY[] = {"Devastators", "?Lootas A", "Immortals", "Scourges", "Broadsides", "?Havocs", "?Dark Reapers", "?Hive Guard", "?Heavy Weapons"};
  vector<string> v; if (pack & 1) { v.push_back(INFA[f]); v.push_back(ASL[f]); } if (pack & 2) v.push_back(HVY[f]); static const char* HER[] = {"Captain", "Warboss", "Ruler", "Archon", "Commander", "Exalted", "Farseer", "Hive Tyrant", "Vindicare Assassin"}; if (pack & 16) v.push_back(HER[f]); return v; }      // 4: no scout cards of the baseline; 16: the hero
// A tile of a published map: its printed id, column, top edge in half tiles, Cover, objective points. Fills the lines of the scenario and gives the name of each tile
struct MapTile { const char* id; int col, y, cover, pts; };
static std::map<string, string> tilesOf(Scen& s, vector<MapTile> t) { std::sort(t.begin(), t.end(), [](const MapTile& a, const MapTile& b) { return a.col != b.col ? a.col < b.col : a.y < b.y; }); int nc = t.back().col + 1; s.lines.assign(nc, {}); s.off.assign(nc, 99); s.cols = true; s.square = false; s.gen = true; std::map<string, string> nm;
  for (auto& q : t) { auto& l = s.lines[q.col]; if (l.empty()) s.off[q.col] = q.y; if (q.y != s.off[q.col] + 2 * (int)l.size()) { fprintf(stderr, "bad map tile %s\n", q.id); exit(1); } nm[q.id] = string(1, 'A' + q.col) + std::to_string(l.size() + 1); l.push_back({q.cover, q.pts}); } return nm; }
static void loadScen() { typedef vector<vector<std::pair<int, int>>> L; SC.clear(); auto P = [](Scen s) { s.build(); SC.push_back(s); };
  // Draft scenario book of 26 December 2026 (staggered lines). Side 0 is Player 1 or the attacker.
  { Scen s; s.name = "Capture the flag"; s.kind = 0; s.target = 7; s.square = false; s.routEnds = true; s.lines = L{{{1,0},{2,0}}, {{1,0},{0,0},{1,1},{2,0}}, {{2,2},{0,1},{3,3},{0,1},{2,2}}, {{2,0},{1,1},{0,0},{1,0}}, {{2,0},{1,0}}}; s.off = {3,2,1,2,5}; s.dep[0] = {"B5"}; s.dep[1] = {"A1"}; s.scouted[0] = {"B5","D4","C4"}; s.scouted[1] = {"A1","A2","B2"}; P(s); }
  { Scen s; s.name = "Attack and defend"; s.kind = 3; s.target = 3; s.square = false; s.limit = 10; s.lines = L{{{2,0},{1,0},{2,0}}, {{1,0},{0,0},{0,0},{1,0}}, {{1,1},{0,0},{0,1},{0,0},{1,1}}, {{2,0},{1,0},{1,0},{2,0}}, {{3,0},{1,0}}}; s.off = {3,2,1,2,5}; s.dep[0] = {"A1","C1"}; s.dep[1] = {"A5"}; s.scouted[0] = {"A1","B1","C1"}; s.scouted[1] = {"A4","B4","C4","D4","A5","B5"}; s.control[1] = {"A3","C3","E3"}; P(s); }
  // Test layout after scenario 10 of Undaunted: Normandy, to be replaced by an original map.
  { Scen s; s.name = "The beacon"; s.kind = 0; s.target = 5; s.square = false; s.routEnds = true; s.cols = true; s.beaconAt = "B3"; s.startInit = 1; s.lines = L{{{3,0},{0,0},{0,0},{0,0}}, {{2,0},{0,0},{1,1},{0,0},{2,0}}, {{2,0},{1,1},{1,2},{1,1}}, {{3,0},{1,0},{1,1},{1,1},{1,0}}}; s.off = {2,1,2,1}; s.dep[0] = {"A2"}; s.dep[1] = {"D2","D5"}; s.scouted[0] = {"A2","B3"}; s.scouted[1] = {"D2","D3","D4","D5"}; P(s); }
  // Old square maps, kept for the rule checks (4, 5, 6)
  { Scen s; s.name = "Old capture"; s.kind = 0; s.target = 5; s.square = true; s.lines = L{{{2,1},{0,0},{1,0},{1,0}}, {{0,0},{2,2},{3,1},{1,0}}, {{1,0},{3,1},{2,2},{0,0}}, {{1,0},{1,0},{0,0},{2,1}}}; s.off = {0,0,0,0}; s.dep[0] = {"A4"}; s.dep[1] = {"D1"}; s.scouted[0] = {"A4","A3","B4"}; s.scouted[1] = {"D1","D2","C1"}; P(s); }
  { Scen s; s.name = "Old defend"; s.kind = 1; s.target = 20; s.square = true; s.lines = L{{{1,0},{0,0},{2,0},{1,1},{0,0}}, {{1,0},{0,0},{2,1},{1,0},{1,0}}, {{2,0},{1,0},{0,0},{3,1},{0,0}}}; s.off = {0,0,0}; s.dep[0] = {"A2"}; s.dep[1] = {"D2"}; s.scouted[0] = {"A1","A2","A3"}; s.scouted[1] = {"C1","C2","C3","D1","D2","D3","E1","E2","E3"}; P(s); }
  { Scen s; s.name = "Old deathmatch"; s.kind = 2; s.target = 0; s.square = true; s.lines = L{{{1,0},{2,0},{2,0},{1,0}}, {{1,0},{0,0},{0,0},{1,0}}, {{0,0},{3,0},{3,0},{0,0}}}; s.off = {0,0,0}; s.dep[0] = {"A2"}; s.dep[1] = {"D2"}; s.scouted[0] = {"A1","A2","A3"}; s.scouted[1] = {"D1","D2","D3"}; P(s); }
  // Maps of Undaunted: Normandy, to test how our factions play on them (7 to 18, scenarios 1 to 12 of its book; 3, 4, 5, 7, 8 and 9 read from the pages on 29 December). Side 0 is the side with a place to take, or the US. Hills count as Cover 3.
  // Kind 4: side 0 wins with its objective points or a Full Rout, side 1 with a Full Rout. Our starting decks; squads A and B use the first two entry tiles.
  auto N = [&](Scen s, vector<MapTile> t, vector<const char*> d0, vector<const char*> d1, vector<const char*> s0, vector<const char*> s1, vector<const char*> c0, vector<const char*> c1, const char* beacon = nullptr) { auto nm = tilesOf(s, t); auto V = [&](vector<const char*>& x) { vector<string> r; for (auto q : x) r.push_back(nm.at(q)); return r; }; s.dep[0] = V(d0); s.dep[1] = V(d1); s.scouted[0] = V(s0); s.scouted[1] = V(s1); s.control[0] = V(c0); s.control[1] = V(c1); if (beacon) s.beaconAt = nm.at(beacon); P(s); return nm; };
  { Scen s; s.name = "N1 La Raye"; s.kind = 0; s.target = 5; s.routEnds = true; s.startInit = 0;
    N(s, {{"2B",0,2,2,1},{"16B",0,4,2,1},{"6A",0,6,1,2},{"17B",1,1,3,0},{"13B",1,3,1,2},{"3B",1,5,0,0},{"7A",2,0,2,1},{"12B",2,2,0,0},{"8A",2,4,2,0},{"4B",3,1,0,0},{"5B",3,3,1,3},{"11B",3,5,0,0}}, {"17B"}, {"5B"}, {"2B","17B"}, {"8A"}, {}, {"5B"}); }
  { Scen s; s.name = "N2 Montmartin-en-Graignes"; s.kind = 4; s.goal[0] = 1; s.startInit = 0;
    N(s, {{"7A",0,3,2,0},{"3B",0,5,0,0},{"6B",0,7,1,1},{"15B",1,0,2,0},{"10B",1,2,0,0},{"2B",1,4,2,0},{"12B",1,6,0,0},{"5B",1,8,1,1},{"4A",2,1,3,0},{"16B",2,3,2,0},{"11B",2,5,0,0},{"18B",2,7,3,0},{"9B",3,2,0,0},{"8A",3,4,2,0},{"1B",3,6,1,1}}, {"15B","4A"}, {"18B"}, {"15B","10B","4A","9B"}, {"18B"}, {}, {}); }
  { Scen s; s.name = "N3 Raid Across the Canal"; s.kind = 0; s.target = 6; s.routEnds = true; s.startInit = 1;
    N(s, {{"1A",0,1,0,2},{"7A",0,3,2,0},{"10B",0,5,0,0},{"5A",0,7,1,2},{"6A",1,0,1,2},{"3B",1,2,0,0},{"12B",1,4,0,0},{"9B",1,6,0,0},{"17B",1,8,3,0},{"13A",2,1,0,1},{"15A",2,3,0,1},{"14A",2,5,0,1},{"18A",2,7,0,3},{"4A",3,2,3,0},{"11B",3,4,0,0},{"2B",3,6,2,0}}, {"1A"}, {"11B"}, {"7A","3B"}, {"14A","11B","2B"}, {"1A"}, {}); }
  { Scen s; s.name = "N4 Behind Enemy Lines"; s.kind = 0; s.target = 5; s.routEnds = true; s.startInit = 0;
    N(s, {{"13B",0,1,1,1},{"4A",0,3,3,0},{"10A",0,5,1,2},{"2B",1,0,2,0},{"7A",1,2,2,0},{"8A",1,4,2,0},{"5A",1,6,1,0},{"14A",2,1,0,1},{"17A",2,3,0,2},{"15A",2,5,0,1},{"3B",3,0,0,0},{"12B",3,2,0,0},{"11B",3,4,0,0},{"9B",3,6,0,0},{"6A",4,1,1,0},{"1B",4,3,1,1},{"18B",4,5,3,0}}, {"13B","10A"}, {"14A","15A"}, {"2B","5A"}, {}, {"13B","10A"}, {"14A","17A","15A"}); }
  { Scen s; s.name = "N5 Crossing the Vire"; s.kind = 4; s.goal[0] = 2; s.startInit = 0;
    N(s, {{"1A",0,3,0,0},{"5A",1,2,1,0},{"3A",1,4,3,0},{"10B",2,1,0,0},{"9B",2,3,0,0},{"12B",2,5,0,0},{"14A",3,0,0,0},{"18A",3,2,0,1},{"15A",3,4,0,0},{"17A",3,6,0,1},{"7A",4,1,2,0},{"8B",4,3,1,0},{"16B",4,5,2,0},{"4A",5,2,3,0},{"6A",5,4,1,0},{"2B",6,3,2,0}}, {"5A","1A"}, {"2B"}, {"1A","5A","3A"}, {"18A","17A","7A","8B","16B","4A","6A","2B"}, {}, {}); }
  { Scen s; s.name = "N6 Desperate Withdrawal"; s.kind = 4; s.goal[0] = 1; s.startInit = 1;
    N(s, {{"1A",0,0,0,1},{"6A",0,2,1,0},{"7A",0,4,2,0},{"5A",1,1,1,0},{"4B",1,3,0,0},{"14B",1,5,1,0},{"9B",2,2,0,0},{"12B",2,4,0,0},{"13B",2,6,1,0},{"16B",3,1,2,0},{"11B",3,3,0,0},{"10B",3,5,0,0},{"18B",4,2,3,0},{"2B",4,4,2,0},{"15B",4,6,2,0},{"17B",5,1,3,0},{"3A",5,3,3,0},{"8A",5,5,2,0}}, {"15B"}, {"3A","17B"}, {"10B","2B","15B"}, {"18B","2B","17B","3A"}, {}, {}); }
  { Scen s; s.name = "N7 La Huberderie"; s.kind = 0; s.target = 10; s.routEnds = true; s.startInit = 0;
    N(s, {{"13B",0,0,1,1},{"2B",0,2,2,2},{"16B",0,4,2,2},{"18B",0,6,3,1},{"17B",1,1,3,1},{"8A",1,3,2,2},{"15B",1,5,2,1},{"7A",2,0,2,2},{"3B",2,2,0,0},{"9B",2,4,0,0},{"5B",2,6,1,2},{"1B",3,1,1,2},{"6B",3,3,1,3},{"12B",3,5,0,0},{"11B",4,0,0,0},{"10B",4,2,0,0},{"4B",4,4,0,0},{"14B",4,6,1,1}}, {"13B","18B"}, {"6B"}, {"2B","16B"}, {"7A","3B","14B"}, {"13B","18B"}, {"6B"}); }
  { Scen s; s.name = "N8 Streets of Tessy-sur-Vire"; s.kind = 0; s.target = 7; s.routEnds = true; s.startInit = 0;
    N(s, {{"12A",0,4,1,1},{"17A",0,6,0,0},{"7B",1,3,1,1},{"8B",1,5,1,1},{"14A",1,7,0,0},{"6B",2,2,1,2},{"1B",2,4,1,2},{"10A",2,6,1,1},{"15A",2,8,0,0},{"4B",3,1,0,0},{"11B",3,3,0,0},{"5B",3,5,1,2},{"18A",3,7,0,0},{"16A",4,0,3,0},{"2A",4,2,3,0},{"3B",4,4,0,0},{"13A",4,6,0,0},{"9A",4,8,3,0}}, {"2A","16A"}, {"10A","7B"}, {"4B","11B","16A","2A","3B"}, {"12A","7B","10A","9A"}, {}, {}); }
  { Scen s; s.name = "N9 Reinforcements"; s.kind = 4; s.goal[0] = 1; s.startInit = 1;
    N(s, {{"1B",0,2,1,0},{"8B",0,4,1,0},{"14B",1,1,1,0},{"6B",1,3,1,0},{"5B",1,5,1,0},{"7B",2,0,1,0},{"12B",2,2,0,0},{"4B",2,4,0,0},{"11B",3,1,0,0},{"3B",3,3,0,0},{"10B",3,5,0,0},{"18B",4,0,3,0},{"17B",4,2,3,0},{"15B",4,4,2,0},{"9A",5,1,3,1},{"2A",5,3,3,1},{"16A",5,5,3,1}}, {"8B"}, {"14B","18B"}, {"1B","8B","6B","5B"}, {"14B","7B","18B"}, {}, {}); }
  { Scen s; s.name = "N10 Critical Intelligence"; s.kind = 0; s.target = 5; s.routEnds = true; s.startInit = 1;
    N(s, {{"18B",0,1,3,0},{"4B",0,3,0,0},{"9B",0,5,0,0},{"10B",0,7,0,0},{"15B",1,0,2,0},{"3B",1,2,0,0},{"6B",1,4,1,1},{"12B",1,6,0,0},{"2B",1,8,2,0},{"16B",2,1,2,0},{"5B",2,3,1,1},{"1B",2,5,1,2},{"11A",2,7,1,1},{"17B",3,0,3,0},{"14B",3,2,1,0},{"7B",3,4,1,1},{"8B",3,6,1,1},{"13B",3,8,1,0}}, {"4B"}, {"14B","13B"}, {"4B","6B"}, {"14B","7B","8B","13B"}, {}, {}, "6B"); }
  { Scen s; s.name = "N11 Hill 314"; s.kind = 4; s.goal[0] = 1; s.startInit = 0;      // the Germans attack: side 0
    N(s, {{"1B",0,0,1,0},{"6A",0,2,1,0},{"15B",0,4,2,0},{"12A",1,1,1,0},{"18B",1,3,3,0},{"2A",1,5,3,1},{"8A",2,0,2,0},{"3A",2,2,3,0},{"4A",2,4,3,0},{"9A",2,6,3,1},{"11A",3,1,1,0},{"17B",3,3,3,0},{"16A",3,5,3,1},{"14B",4,0,1,0},{"5A",4,2,1,0},{"7A",4,4,2,0}}, {"1B","8A"}, {"2A","9A"}, {"1B","6A","12A","8A","11A","14B","5A"}, {"15B","4A","7A"}, {}, {"2A","9A","16A"}); }
  { Scen s; s.name = "N12 Mortain"; s.kind = 0; s.target = 10; s.routEnds = true; s.startInit = 1;
    N(s, {{"4A",0,0,3,2},{"16A",0,2,3,2},{"17B",0,4,3,2},{"12A",1,1,1,0},{"10A",1,3,1,0},{"13B",1,5,1,0},{"7B",2,0,1,1},{"5B",2,2,1,1},{"1B",2,4,1,2},{"6A",2,6,1,1},{"8B",3,1,1,0},{"11A",3,3,1,0},{"14B",3,5,1,0},{"3A",4,0,3,2},{"2A",4,2,3,2},{"18B",4,4,3,2}}, {"16A"}, {"2A"}, {"10A"}, {"11A"}, {"4A","16A","17B"}, {"3A","2A","18B"}); }
  // Official extra scenarios 13 to 17 (maps 19 to 23), read from the publisher's files on 29 December. Maps drawn in rows are entered with rows as lines.
  // 13 Castle Itter: the Germans attack (side 0) and need 5 of the 6 points the defenders hold. The coalition is one faction here.
  { Scen s; s.name = "N13 Castle Itter"; s.kind = 4; s.goal[0] = 5; s.startInit = 1;
    N(s, {{"15A",0,2,0,0},{"13A",0,4,0,0},{"14A",0,6,0,0},{"5A",1,1,1,0},{"4A",1,3,3,0},{"3A",1,5,3,0},{"7A",2,0,2,0},{"17B",2,2,3,0},{"16A",2,4,3,1},{"2A",2,6,3,1},{"18B",3,1,3,0},{"9A",3,3,3,1},{"1B",3,5,3,3},{"11B",4,2,0,0},{"10A",4,4,1,0},{"8B",5,1,1,0},{"12A",5,3,1,0}}, {"8B","7A"}, {"1B"}, {"15A","4A","7A","17B","11B","8B"}, {}, {}, {"16A","2A","9A","1B"}); }
  // 14 Night Owls: 6 points each. Not used: US squad A cannot be bolstered.
  { Scen s; s.name = "N14 Night Owls"; s.kind = 0; s.target = 6; s.routEnds = true; s.startInit = 0;
    N(s, {{"13B",0,5,1,1},{"6B",1,4,1,1},{"12B",1,6,0,0},{"2B",2,3,2,2},{"1A",2,5,0,0},{"15B",2,7,2,0},{"8B",2,9,1,1},{"11B",3,2,0,0},{"4B",3,4,0,0},{"10B",3,6,0,0},{"5B",3,8,1,0},{"16A",4,3,3,2},{"7B",4,5,1,0},{"9A",4,7,3,0},{"14B",4,9,1,1}}, {"2B","8B"}, {"13B","16A"}, {"8B","5B"}, {"16A","7B"}, {"2B","14B"}, {"13B"}); }
  // 15 Entrapment: the Germans attack (side 0) from three tiles and need 6 points; here they enter from two of them.
  { Scen s; s.name = "N15 Entrapment"; s.kind = 4; s.goal[0] = 6; s.startInit = 0;
    N(s, {{"17B",0,4,3,1},{"15B",0,6,2,1},{"13B",1,1,1,0},{"11A",1,3,1,0},{"8A",1,5,2,0},{"7B",1,7,1,0},{"18B",2,0,3,1},{"6B",2,2,1,0},{"1A",2,4,0,3},{"9B",2,6,0,0},{"16B",2,8,2,1},{"3B",3,1,0,2},{"12A",3,3,1,0},{"5A",3,5,1,0},{"4B",3,7,0,2},{"2B",4,4,2,1},{"14B",4,6,1,0},{"10B",5,5,0,0}}, {"13B","14B"}, {"1A"}, {"10B","6B","8A","5A"}, {"6B","8A","5A"}, {"13B","14B","7B"}, {"1A"}); }
  // 16 The Bridge at La Fiere: side 0 drops by parachute and needs the 1 point of the bridge. Here each of its two squads lands on the tile two dice give, and its recruits enter there.
  { Scen s; s.name = "N16 The Bridge at La Fiere"; s.kind = 4; s.goal[0] = 1; s.startInit = 0;
    auto nm = N(s, {{"15A",0,1,0,0},{"18A",0,3,0,1},{"14A",0,5,0,0},{"13A",0,7,0,0},{"2B",1,0,2,0},{"4B",1,2,0,0},{"3B",1,4,0,0},{"16B",1,6,2,0},{"17B",1,8,3,0},{"5A",2,1,1,0},{"6A",2,3,1,0},{"7A",2,5,2,0},{"12B",2,7,0,0},{"8A",3,2,2,0},{"9A",3,4,3,0},{"10A",3,6,1,0},{"11A",3,8,1,0}}, {"6A","7A"}, {"8A","11A"}, {}, {}, {}, {"18A","8A","11A"});
    Scen& q = SC.back(); q.drop = true; const char* id[19] = {nullptr, nullptr, "2B","3B","4B","5A","6A","7A","8A","9A","10A","11A","12B","13A","14A","15A","16B","17B","18A"}; for (int z = 0; z < 19; z++) q.dropT[z] = id[z] ? q.at(nm.at(id[z])) : -1; }
  // 17 Battle of San Pietro: 4 points each. Not used: squad C bolstered only by its own leader; the Germans start with machine gunners alone.
  { Scen s; s.name = "N17 Battle of San Pietro"; s.kind = 0; s.target = 4; s.routEnds = true; s.startInit = 0;
    N(s, {{"9A",0,2,3,2},{"11B",0,4,0,0},{"18B",0,6,3,0},{"17B",0,8,3,0},{"5A",1,1,1,1},{"16A",1,3,3,2},{"3B",1,5,0,0},{"15B",1,7,2,0},{"12A",2,0,1,0},{"14B",2,2,1,1},{"10A",2,4,1,1},{"2A",2,6,3,2},{"1B",3,1,1,0},{"8B",3,3,1,0},{"6B",3,5,1,0},{"4A",3,7,3,0},{"7B",4,4,1,0},{"13B",4,6,1,0}}, {"12A","1B"}, {"17B"}, {"5A","12A","1B","8B","6B","7B","13B"}, {"18B","17B","16A","2A"}, {}, {}); }
 }
