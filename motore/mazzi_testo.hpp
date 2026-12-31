// Fatto da compila.sh con mazzi_approvati.txt: non cambiarlo a mano
static const char* MAZZI_TESTO = R"MAZZI(
SM Assault M. (Assault) | n=2
ORK Big Boss (Command) | a1=COMMAND,3; u0=STRAT,3,COMMAND,3
ORK Lootas A | split=Lootas A (Attack),2
ORK Lootas B | split=Lootas B (Attack),2
ORK Lootas A (Attack) | u0=WRATH,1,ATTACK,3
ORK Lootas B (Attack) | u0=WRATH,1,ATTACK,3
NEC Overlord | u0=STRAT,0,SUPPORT,1
NEC Cryptek (Ready) | a0=BOLSTER,1
NEC Wraiths | n=5; df=5; u0=WARP,0,STALK,2,0,9,0,11
NEC Flayed Ones | df=5
TAU Ethereal | a1=COMMAND,3
CHA Champion A | a+=COMMAND,1; u0=STRAT,2,COMMAND,2
CHA Champion B | a+=COMMAND,1; u0=STRAT,2,COMMAND,2
DRU Archon | split=Archon (Command),1
DRU Archon (Command) | a2=COMMAND,2
DRU Dracon | a0=BOLSTER,1; a1=COMMAND,3; u0=STRAT,0,BOLSTER,2
TAU Fireblade* | a1=GUIDE,2; u0=WARP,1,GUIDE,3
ORK Lootas A (Attack) | a3-
ORK Lootas B (Attack) | a3-
AEL Wayseer | u1=STRAT,2,SUPPORT,2
)MAZZI";
static const char* CORREZIONI_TESTO = R"MAZZI(
# Dove i dati del simulatore non dicono quello che c'e' scritto sulla carta: online vale la carta. Stesso formato di mazzi_approvati.txt
TAU Fireblade A | a1=GUIDE,2,0,9,1; u0=WARP,1,GUIDE,3,0,9,1
TAU Fireblade B | a1=GUIDE,2,0,9,2; u0=WARP,1,GUIDE,3,0,9,2
ORK Big Boss (Command) | u-; u0=WRATH,2,WAAAGH,2
TYR Termagants (Group Move) | a3-
TYR Hormagaunts (Group Move) | a3-
)MAZZI";
