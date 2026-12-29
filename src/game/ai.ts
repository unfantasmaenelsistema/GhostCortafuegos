import { FAMILY_IDS } from './data';
import { cardRisk, defenseFor, fits, info, isClear, migrates, playable, top } from './engine';
import type { Rng } from './engine';
import type { Action, Family, GameState, Level } from './types';

/** Parte de los turnos en que cada nivel juega la primera carta que ve */
const CARELESS: Record<Level, number> = { junior: 0.7, senior: 0.3, experta: 0 };

/** Valor de quedarse con `rest` tras dejar `card` a la vista */
function restValue(rest: string[], card: string, family: Family): number {
  if (!rest.length) return 1000;
  const next = rest.filter((c) => fits(c, card, family)).length;
  // Una defensa guardada vale por el ataque que para y como comodín para el final
  const kept = Math.min(2, rest.filter((c) => info(c).kind === 'defense').length);
  // Quedarse solo con servicios en claro impide cerrar
  return next * 0.4 - rest.reduce((n, c) => n + cardRisk(c), 0) + kept * 1.5 - (rest.every(isClear) ? 4 : 0);
}

/** Jugada para quien tiene el turno. Solo usa su mano y lo que está a la vista de todos */
export function planTurn(s: GameState, rng: Rng = Math.random, level: Level = s.level): Action {
  const options = playable(s);
  if (!options.length) return s.phase === 'drawn' || s.bonus ? { type: 'pass' } : { type: 'draw' };
  const random = <T>(xs: T[]): T => xs[Math.floor(rng() * xs.length)];
  const rivals = s.players.map((_, i) => i).filter((i) => i !== s.turn);
  if (rng() < CARELESS[level]) return { type: 'play', card: random(options), to: random(rivals), family: random(FAMILY_IDS) };

  // Se ataca a quien está más cerca de cerrar
  const least = Math.min(...rivals.map((i) => s.players[i].hand.length));
  const to = random(rivals.filter((i) => s.players[i].hand.length === least));
  let best: { v: number; a: Action } | null = null;
  for (const card of options) {
    const c = info(card);
    const rest = s.players[s.turn].hand.filter((x) => x !== card);
    const extra = migrates(card, top(s)) ? 3 : 0;
    for (const family of c.kind === 'defense' ? FAMILY_IDS : [c.kind === 'service' ? c.service.family : s.family]) {
      const v = restValue(rest, card, family) + extra + rng() * 0.3;
      if (!best || v > best.v) best = { v, a: { type: 'play', card, to, family } };
    }
  }
  return best!.a;
}

export function cpuAction(s: GameState, rng: Rng = Math.random): Action | null {
  if (s.phase === 'respond') {
    const { id, to } = s.attack!;
    if (!s.players[to].cpu) return null;
    return { type: defenseFor(id, s.players[to].hand) ? 'defend' : 'take' };
  }
  return (s.phase === 'play' || s.phase === 'drawn') && s.players[s.turn].cpu ? planTurn(s, rng) : null;
}
