import { FAMILY_IDS, LEVELS, TARGETS } from './data';
import { DECK, info } from './engine';
import { QUESTIONS } from './quiz';
import type { GameState } from './types';

const SAVE_KEY = 'ghostcortafuegos_save_v1';
const MUTE_KEY = 'ghostcortafuegos_muted_v1';

const int = (v: unknown, min: number, max: number): boolean => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;

/** Comprueba la partida entera: una dañada se descarta en vez de romper la pantalla */
export function isValidSave(v: unknown): v is GameState {
  try {
    const s = v as GameState;
    const n = s.players.length;
    if (s.version !== 1 || !int(n, 2, 4) || !Object.hasOwn(LEVELS, s.level) || !TARGETS.some((t) => t.value === s.target)) return false;
    if (![s.quiz, s.fast, s.bonus].every((b) => typeof b === 'boolean') || !['play', 'drawn', 'respond', 'round'].includes(s.phase)) return false;
    if (!int(s.turn, 0, n - 1) || !int(s.starter, 0, n - 1) || !int(s.round, 1, 999) || !int(s.stalled, 0, n) || !int(s.nextLog, 1, 1e6) || !FAMILY_IDS.includes(s.family)) return false;
    if (!s.players.every((p) => typeof p.name === 'string' && typeof p.cpu === 'boolean' && typeof p.down === 'boolean' && int(p.risk, 0, 9999) && Array.isArray(p.hand))) return false;
    // Ninguna carta puede faltar ni estar repetida
    const cards = [...s.deck, ...s.discard, ...s.players.flatMap((p) => p.hand)];
    if (!s.discard.length || cards.length !== DECK.length || new Set(cards).size !== DECK.length || !cards.every((c) => DECK.includes(c))) return false;
    if ((s.phase === 'round') !== (s.result !== null) || (s.phase !== 'round' && s.players.some((p) => !p.hand.length))) return false;
    if (s.result && (s.result.added.length !== n || !s.result.added.every((x) => int(x, 0, 9999)) || !(s.result.closer === null || int(s.result.closer, 0, n - 1)))) return false;
    if ((s.phase === 'drawn') !== (s.drawn !== null) || (s.drawn !== null && !s.players[s.turn].hand.includes(s.drawn))) return false;
    if ((s.phase === 'respond') !== (s.attack !== null)) return false;
    if (s.attack && (s.attack.from !== s.turn || !int(s.attack.to, 0, n - 1) || s.attack.to === s.turn || info(s.discard[s.discard.length - 1]).id !== s.attack.id)) return false;
    if (!s.asked.every((id) => QUESTIONS.some((q) => q.id === id))) return false;
    return s.log.every((l) => typeof l.text === 'string' && int(l.id, 1, 1e6) && (l.p === null || int(l.p, 0, n - 1)));
  } catch {
    return false;
  }
}

/** Guarda la partida en curso; al terminar, la borra */
export function saveGame(s: GameState): void {
  try {
    if (s.phase === 'over') localStorage.removeItem(SAVE_KEY);
    else localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch {
    // Sin almacenamiento se puede jugar igual, pero la partida no se conserva
  }
}

export function loadGame(): GameState | null {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null');
    return isValidSave(v) ? v : null;
  } catch {
    return null;
  }
}

export function loadMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, String(muted));
  } catch {
    // La preferencia dura hasta cerrar la página
  }
}
