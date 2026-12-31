# Stato del gioco online

Chi riprende il lavoro in un'altra chat comincia da qui. Il compito è in `claude/PROMPT_OPUS_5_6_GIOCO_ONLINE.md` (Project "undauted 40k").

- **Autore del gioco:** Matteo. **Sorgenti:** questo repository (`xLUPOx/wh40kt-teo`), scelto da lui il 31 dicembre 2026.
- **Il Project è montato in sola lettura in `/mnt/project`** con i nomi appiattiti (`undaunted40k_project_sim40k_bilanciamento_engine.hpp`): non serve copiare niente a mano.

## Versioni delle pagine usate
| Pagina | Versione | sha256 (inizio) |
|---|---|---|
| Carte | 1798719709-9b61 | bca36155 |
| Rulebook | 1798718984-ccb3 | c20b78cc |
| Scenario book | 1798718985-7bc6 | 3db27bbb |
| Quick reference | 1798659739-87d7 | c90b8f63 |

## Com'è fatto
- `motore/`: il motore del simulatore con i punti di scelta di una persona (`Tavolo`, `TAV`, `UMANO` in `engine.hpp`), `api.cpp` (comandi e JSON), `compila.sh`. Una partita è un blocco di byte (`Stato`); un comando che ha bisogno di una scelta o dei dadi si ferma e chiede, poi si rifà dall'inizio con le risposte.
- `comune/`: JavaScript uguale nel programma e nel browser. `motore.mjs` apre il WebAssembly, `partita.mjs` tiene una partita (posti, viste, annulla, bot, salvataggio).
- `server/`: programma Node. `web/`: la pagina. `strumenti/`: estrazione delle carte, degli scenari e dei documenti dalle pagine di Matteo. `prove/`: prove automatiche.

## Controlli del giro 0
- `rules.cpp` 7128 controlli, 0 errori. Serie di riferimento: SM 49, ORK 78, NEC 74, DRU 50, TAU 40, CHA 50, AEL 28, TYR 38, AM 45, Player 1 50,3%.
- Motore con le scelte: 1080 partite tra bot (15 mappe, 72 scontri, seme 5000) identiche a quello del simulatore.
- Carte: 256 carte e 3 schede prese dalla pagina; tutte le 245 carte del motore hanno la loro. Mappe: 2402 controlli, 0 differenze.
