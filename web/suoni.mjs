// I suoni. Per ora tacciono: arrivano nel giro 4, dopo il permesso di Matteo. Il gioco li chiama gia' per nome.
import { memoria } from './dom.mjs';
let acceso = memoria.leggi('suoni', true);
export const suoniAccesi = () => acceso; export const commutaSuoni = () => { acceso = !acceso; memoria.scrivi('suoni', acceso); return acceso; };
export function suona() { }
