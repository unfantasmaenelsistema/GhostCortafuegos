import { ATTACK_RISK, ATTACKS, COPIES, DEFENSE_RISK, DEFENSES, FAMILIES, FAMILY_IDS, MARKS, SERVICES } from './data';
import type { Service } from './data';
import type { Action, AttackId, DefenseId, Family, GameConfig, GameState } from './types';

export type Rng = () => number;
export type CardInfo = { kind: 'service'; id: string; service: Service } | { kind: 'attack'; id: AttackId } | { kind: 'defense'; id: DefenseId };

export const HAND = 7;
const LOG_MAX = 40;

const copies = (ids: string[], n: number) => ids.flatMap((id) => Array.from({ length: n }, (_, k) => `${id}-${k + 1}`));
export const DECK: string[] = [...copies(Object.keys(SERVICES), COPIES.service), ...copies(Object.keys(ATTACKS), COPIES.attack), ...copies(Object.keys(DEFENSES), COPIES.defense)];

const INFO = new Map<string, CardInfo>(
  DECK.map((c) => {
    const id = c.slice(0, c.lastIndexOf('-'));
    return [c, id in SERVICES ? { kind: 'service', id, service: SERVICES[id] } : id in ATTACKS ? { kind: 'attack', id: id as AttackId } : { kind: 'defense', id: id as DefenseId }];
  })
);
export const info = (card: string): CardInfo => INFO.get(card)!;

export function cardName(card: string): string {
  const c = info(card);
  return c.kind === 'service' ? `${c.service.name} (${c.service.port})` : c.kind === 'attack' ? ATTACKS[c.id].name : DEFENSES[c.id].name;
}

export function cardRisk(card: string): number {
  const c = info(card);
  return c.kind === 'service' ? MARKS[c.service.mark].risk : c.kind === 'attack' ? ATTACK_RISK : DEFENSE_RISK;
}

export const handRisk = (hand: string[]): number => hand.reduce((n, c) => n + cardRisk(c), 0);
export const isClear = (card: string): boolean => {
  const c = info(card);
  return c.kind === 'service' && c.service.mark === 'claro';
};

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const top = (s: Pick<GameState, 'discard'>): string => s.discard[s.discard.length - 1];

/** ¿Coincide la carta con la que está a la vista? No mira de quién es el turno */
export function fits(card: string, topCard: string, family: Family): boolean {
  const c = info(card);
  if (c.kind === 'defense') return true;
  if (c.kind === 'attack') return ATTACKS[c.id].family === family;
  const t = info(topCard);
  return c.service.family === family || (t.kind === 'service' && t.service.mark === c.service.mark);
}

/** Motivo por el que no se puede jugar una carta, o null si se puede */
export function whyNot(s: GameState, card: string): string | null {
  const hand = s.players[s.turn].hand;
  if (s.phase === 'drawn' && card !== s.drawn) return 'Solo puedes jugar la carta que acabas de robar.';
  if (!fits(card, top(s), s.family)) return info(card).kind === 'attack' ? `Solo se juega sobre ${FAMILIES[ATTACKS[info(card).id as AttackId].family].name}.` : 'No coincide en familia ni en sello.';
  if (hand.length === 1 && isClear(card)) return 'No puedes cerrar la ronda con un servicio en claro.';
  return null;
}

export const playable = (s: GameState): string[] => (s.phase === 'play' || s.phase === 'drawn' ? s.players[s.turn].hand.filter((c) => !whyNot(s, c)) : []);

/** ¿Es la versión cifrada del servicio en claro que está a la vista? */
export function migrates(card: string, topCard: string): boolean {
  const t = info(topCard);
  return t.kind === 'service' && t.service.by === info(card).id;
}

export function penalty(attack: AttackId, hand: string[]): number {
  return { ddos: 0, phishing: 2, bruta: Math.min(4, 1 + hand.filter(isClear).length), ransomware: 3 }[attack];
}

export const defenseFor = (attack: AttackId, hand: string[]): string | undefined => hand.find((c) => info(c).id === ATTACKS[attack].stop);
export const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;

function log(s: GameState, p: number | null, text: string): void {
  s.log = [{ id: s.nextLog++, p, text }, ...s.log].slice(0, LOG_MAX);
}

/** Roba hasta n cartas; si se acaba el mazo, baraja el descarte menos la carta a la vista */
function draw(s: GameState, p: number, n: number, rng: Rng): string[] {
  const got: string[] = [];
  while (got.length < n) {
    if (!s.deck.length) {
      if (s.discard.length < 2) break;
      s.deck = shuffle(s.discard.slice(0, -1), rng);
      s.discard = s.discard.slice(-1);
    }
    got.push(s.deck.pop()!);
  }
  s.players[p].hand.push(...got);
  return got;
}

function deal(s: GameState, rng: Rng): void {
  const cards = shuffle(DECK, rng);
  for (const p of s.players) {
    p.hand = cards.splice(0, HAND);
    p.down = false;
  }
  // La primera carta a la vista tiene que ser un servicio
  const first = cards.splice(cards.findIndex((c) => info(c).kind === 'service'), 1)[0];
  const c = info(first);
  Object.assign(s, { deck: cards, discard: [first], family: c.kind === 'service' ? c.service.family : 'web', turn: s.starter, phase: 'play', drawn: null, bonus: false, attack: null, stalled: 0, result: null });
  log(s, null, `Ronda ${s.round}. A la vista: ${cardName(first)}.`);
}

export function createGame(cfg: GameConfig, rng: Rng = Math.random): GameState {
  const names = cfg.players.map((p, i) => p.name.trim() || `Equipo ${i + 1}`);
  const s: GameState = {
    version: 1,
    level: cfg.level,
    target: cfg.target,
    quiz: cfg.quiz,
    fast: cfg.fast,
    players: cfg.players.map((p, i) => ({ name: names.indexOf(names[i]) === i ? names[i] : `${names[i]} (${i + 1})`, cpu: p.cpu, hand: [], risk: 0, down: false })),
    deck: [],
    discard: [],
    family: 'web',
    turn: 0,
    phase: 'play',
    drawn: null,
    bonus: false,
    attack: null,
    round: 1,
    starter: Math.floor(rng() * cfg.players.length),
    stalled: 0,
    result: null,
    asked: [],
    log: [],
    nextLog: 1,
  };
  deal(s, rng);
  return s;
}

function closeRound(s: GameState, closer: number | null): void {
  const added = s.players.map((p) => handRisk(p.hand));
  s.players.forEach((p, i) => (p.risk += added[i]));
  s.result = { closer, added };
  s.attack = null;
  s.bonus = false;
  s.drawn = null;
  s.phase = s.players.some((p) => p.risk >= s.target) ? 'over' : 'round';
  log(s, closer, closer === null ? 'No quedan cartas que robar y nadie puede jugar: se cierra la ronda.' : `${s.players[closer].name} se queda sin cartas y cierra la ronda.`);
}

function endTurn(s: GameState): void {
  s.drawn = null;
  s.bonus = false;
  s.attack = null;
  s.phase = 'play';
  // Un DDoS hace perder un solo turno
  for (;;) {
    s.turn = (s.turn + 1) % s.players.length;
    const p = s.players[s.turn];
    if (!p.down) return;
    p.down = false;
    log(s, s.turn, `${p.name} pierde el turno por el DDoS.`);
  }
}

/** Con el menor riesgo se gana; puede haber empate */
export function winners(s: GameState): number[] {
  const best = Math.min(...s.players.map((p) => p.risk));
  return s.players.flatMap((p, i) => (p.risk === best ? [i] : []));
}

/** Aplica una acción y devuelve la partida nueva, o null si no es legal */
export function apply(prev: GameState, a: Action, rng: Rng = Math.random): GameState | null {
  const s = structuredClone(prev);
  const me = s.players[s.turn];

  if (a.type === 'next') {
    if (s.phase !== 'round') return null;
    s.round++;
    s.starter = (s.starter + 1) % s.players.length;
    deal(s, rng);
    return s;
  }

  if (a.type === 'play') {
    if (!playable(s).includes(a.card)) return null;
    const c = info(a.card);
    const migration = migrates(a.card, top(s));
    if (c.kind === 'defense' && (!a.family || !FAMILY_IDS.includes(a.family))) return null;
    if (c.kind === 'attack' && (a.to === undefined || a.to === s.turn || !s.players[a.to])) return null;
    me.hand = me.hand.filter((x) => x !== a.card);
    s.discard.push(a.card);
    s.stalled = 0;
    s.drawn = null;
    if (c.kind === 'service') s.family = c.service.family;
    if (c.kind === 'defense') s.family = a.family!;
    log(
      s,
      s.turn,
      c.kind === 'service'
        ? `${me.name} juega ${cardName(a.card)}${migration ? ' y migra el servicio: juega otra vez' : ''}.`
        : c.kind === 'defense'
          ? `${me.name} pone en marcha ${cardName(a.card)} y pasa a ${FAMILIES[s.family].name}.`
          : `${me.name} lanza ${cardName(a.card)} contra ${s.players[a.to!].name}.`
    );
    if (!me.hand.length) closeRound(s, s.turn);
    else if (c.kind === 'attack') {
      s.attack = { id: c.id, from: s.turn, to: a.to! };
      s.phase = 'respond';
    } else if (migration) {
      s.bonus = true;
      s.phase = 'play';
    } else endTurn(s);
    return s;
  }

  if (a.type === 'draw') {
    if (s.phase !== 'play' || s.bonus) return null;
    const [card] = draw(s, s.turn, 1, rng);
    if (!card) {
      log(s, s.turn, `${me.name} pasa: no quedan cartas que robar.`);
      if (++s.stalled >= s.players.length) closeRound(s, null);
      else endTurn(s);
      return s;
    }
    s.stalled = 0;
    s.drawn = card;
    s.phase = 'drawn';
    log(s, s.turn, `${me.name} roba una carta.`);
    if (!playable(s).length) endTurn(s);
    return s;
  }

  if (a.type === 'pass') {
    if (s.phase !== 'drawn' && !(s.phase === 'play' && s.bonus)) return null;
    endTurn(s);
    return s;
  }

  // Lo que queda son respuestas a un ataque
  if (s.phase !== 'respond' || !s.attack) return null;
  const { id, to } = s.attack;
  const victim = s.players[to];
  if (a.type === 'defend') {
    const card = defenseFor(id, victim.hand);
    if (!card) return null;
    victim.hand = victim.hand.filter((x) => x !== card);
    // Va debajo: la carta a la vista sigue siendo el ataque
    s.discard.splice(-1, 0, card);
    log(s, to, `${victim.name} para el ataque con ${cardName(card)}.`);
    if (!victim.hand.length) closeRound(s, to);
    else endTurn(s);
    return s;
  }
  if (a.type === 'quiz' && (!s.quiz || s.asked.includes(a.id))) return null;
  const helped = a.type === 'quiz' && a.ok;
  if (a.type === 'quiz') s.asked.push(a.id);
  const full = penalty(id, victim.hand);
  if (id === 'ddos' && !helped) {
    victim.down = true;
    log(s, to, `${victim.name} no aguanta el DDoS.`);
  } else {
    const got = draw(s, to, id === 'ddos' ? 1 : helped ? Math.floor(full / 2) : full, rng).length;
    log(s, to, `${victim.name} ${helped ? 'reduce el daño y ' : ''}${got ? `roba ${plural(got, 'carta')}` : 'no roba ninguna carta'}.`);
  }
  endTurn(s);
  return s;
}
