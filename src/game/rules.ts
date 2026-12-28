import {
  createOfficialDeck,
  getCardDisplayName,
  getHandPoints,
  isWildCard,
  shuffleCards,
} from './deck';
import { calculateMitigatedDraw, SPECIAL_CARD_TIPS } from './education';
import {
  ALL_COLORS,
  AuditReport,
  BotProfile,
  Card,
  CardColor,
  EMPTY_STATS,
  GameConfig,
  GameState,
  LogEntry,
  PROTOCOL_META,
  Player,
  PlayerStats,
  RoundSummary,
} from './types';

export function getNextPlayerIndex(
  current: number,
  playerCount: number,
  direction: 1 | -1,
  steps = 1
): number {
  return (current + direction * steps + playerCount * 10) % playerCount;
}

export function getTopDiscard(state: GameState): Card {
  return state.discardPile[state.discardPile.length - 1];
}

function updatePlayerStats(
  players: Player[],
  index: number,
  updater: (prev: PlayerStats) => PlayerStats
): Player[] {
  return players.map((p, idx) =>
    idx === index ? { ...p, stats: updater(p.stats ?? EMPTY_STATS) } : p
  );
}

function appendLog(
  state: GameState,
  text: string,
  kind: LogEntry['kind'],
  color?: CardColor | 'wild'
): GameState {
  const seq = state.seq + 1;
  const entry: LogEntry = {
    id: seq,
    text,
    color,
    kind,
    timestamp: Date.now(),
  };
  const log = [entry, ...state.log].slice(0, 28);
  return { ...state, seq, log };
}

function setBanner(
  state: GameState,
  text: string,
  tone: CardColor | 'wild' | 'alert'
): GameState {
  const seq = state.seq + 1;
  return { ...state, seq, banner: { id: seq, text, tone } };
}

function maybeSetTip(state: GameState, card: Card, color: CardColor | 'wild'): GameState {
  if (!state.config.learningMode) return state;
  const tip = SPECIAL_CARD_TIPS[card.value];
  if (!tip) return state;
  const seq = state.seq + 1;
  return {
    ...state,
    seq,
    activeTip: { id: seq, title: tip.title, text: tip.text, color },
  };
}

/**
 * Checks whether `card` can legally be played in the current game state.
 */
export function isCardPlayable(card: Card, state: GameState): boolean {
  const top = getTopDiscard(state);
  if (!top) return true;

  if (state.pendingDrawCount > 0 && state.pendingDrawType) {
    if (!state.config.stacking) return false;
    if (state.pendingDrawType === 'draw2') {
      return card.value === 'draw2';
    }
    if (state.pendingDrawType === 'wild4') {
      return card.value === 'wild4';
    }
    return false;
  }

  if (card.color === 'wild') return true;
  if (card.color === state.activeColor) return true;
  if (card.value === top.value) return true;

  return false;
}

export function getPlayableCards(hand: readonly Card[], state: GameState): Card[] {
  return hand.filter((c) => isCardPlayable(c, state));
}

export function handHasColor(hand: readonly Card[], color: CardColor): boolean {
  return hand.some((c) => c.color === color);
}

export function findColorEvidence(hand: readonly Card[], color: CardColor): Card | null {
  return hand.find((c) => c.color === color) ?? null;
}

/** Replenishes draw pile from discard pile while keeping the top card visible. */
export function ensureDrawPile(
  drawPile: readonly Card[],
  discardPile: readonly Card[],
  needed: number,
  rng: () => number = Math.random
): { drawPile: Card[]; discardPile: Card[]; reshuffled: boolean } {
  if (drawPile.length >= needed) {
    return {
      drawPile: drawPile.slice(),
      discardPile: discardPile.slice(),
      reshuffled: false,
    };
  }

  if (discardPile.length <= 1) {
    return {
      drawPile: drawPile.slice(),
      discardPile: discardPile.slice(),
      reshuffled: false,
    };
  }

  const top = discardPile[discardPile.length - 1];
  const rest = discardPile.slice(0, -1);
  const shuffledRest = shuffleCards(rest, rng);

  return {
    drawPile: [...drawPile, ...shuffledRest],
    discardPile: [top],
    reshuffled: true,
  };
}

/** Draws `count` cards for `playerIndex`, auto-reshuffling discard pile if needed. */
export function drawCardsForPlayer(
  state: GameState,
  playerIndex: number,
  count: number,
  rng: () => number = Math.random
): { state: GameState; drawn: Card[] } {
  const ensured = ensureDrawPile(state.drawPile, state.discardPile, count, rng);
  let drawPile = ensured.drawPile;
  const discardPile = ensured.discardPile;
  const drawn: Card[] = [];

  for (let i = 0; i < count; i++) {
    if (drawPile.length === 0) break;
    const card = drawPile[drawPile.length - 1];
    drawPile = drawPile.slice(0, -1);
    drawn.push(card);
  }

  const players = state.players.map((p, idx) => {
    if (idx !== playerIndex) return p;
    const hand = [...p.hand, ...drawn];
    return {
      ...p,
      hand,
      calledUno: hand.length > 1 ? false : p.calledUno,
      unoVulnerable: hand.length > 1 ? false : p.unoVulnerable,
    };
  });

  let next: GameState = {
    ...state,
    players,
    drawPile,
    discardPile,
    reshuffledFlag: ensured.reshuffled ? state.reshuffledFlag + 1 : state.reshuffledFlag,
    updatedAt: Date.now(),
  };

  if (ensured.reshuffled) {
    next = appendLog(next, 'Mazo agotado: descarte rebarajado automáticamente.', 'system');
  }

  return { state: next, drawn };
}

function colorNameEs(color: CardColor): string {
  return `${PROTOCOL_META[color].label} (${PROTOCOL_META[color].protocol})`;
}

export function countColorsInHand(hand: readonly Card[]): Record<CardColor, number> {
  const counts: Record<CardColor, number> = { red: 0, blue: 0, green: 0, yellow: 0 };
  for (const c of hand) {
    if (c.color !== 'wild') counts[c.color]++;
  }
  return counts;
}

export function pickBestColorForAi(hand: readonly Card[], rng: () => number = Math.random): CardColor {
  const counts = countColorsInHand(hand);
  let max = -1;
  let best: CardColor[] = [];
  for (const color of ALL_COLORS) {
    if (counts[color] > max) {
      max = counts[color];
      best = [color];
    } else if (counts[color] === max) {
      best.push(color);
    }
  }
  return best[Math.floor(rng() * best.length)];
}

export function countHumanPlayers(state: GameState): number {
  return state.players.filter((p) => p.kind === 'human').length;
}

function transitionTurn(
  state: GameState,
  targetIndex: number,
  targetPhase: GameState['phase'] = 'playing',
  forceSkipCurtain = false
): GameState {
  const humans = countHumanPlayers(state);
  const previousIndex = state.currentPlayerIndex;
  const target = state.players[targetIndex];
  const needCurtain =
    !forceSkipCurtain &&
    humans >= 2 &&
    target.kind === 'human' &&
    targetIndex !== previousIndex;

  if (needCurtain) {
    return {
      ...state,
      currentPlayerIndex: targetIndex,
      phase: 'pass_device',
      nextHumanIndex: targetIndex,
      resumePhaseAfterPass: targetPhase,
      drawnCardId: null,
      updatedAt: Date.now(),
    };
  }

  return {
    ...state,
    currentPlayerIndex: targetIndex,
    phase: targetPhase,
    nextHumanIndex: null,
    drawnCardId: null,
    updatedAt: Date.now(),
  };
}

export function finalizeRound(state: GameState, winnerIndex: number): GameState {
  const winner = state.players[winnerIndex];
  let pointsEarned = 0;

  const breakdownDraft = state.players.map((p, idx) => {
    const pts = idx === winnerIndex ? 0 : getHandPoints(p.hand);
    pointsEarned += pts;
    return {
      playerId: p.id,
      playerName: p.name,
      cardsLeft: p.hand.length,
      cardPoints: pts,
      stats: p.stats ?? EMPTY_STATS,
    };
  });

  const players = state.players.map((p, idx) =>
    idx === winnerIndex ? { ...p, score: p.score + pointsEarned } : p
  );

  const isTournamentWinner =
    state.config.mode === 'tournament' &&
    players[winnerIndex].score >= state.config.targetScore;

  const breakdown = breakdownDraft.map((row, idx) => ({
    ...row,
    totalScore: players[idx].score,
  }));

  const roundSummary: RoundSummary = {
    roundNumber: state.roundNumber,
    winnerId: winner.id,
    winnerName: winner.name,
    pointsEarned,
    breakdown,
    isTournamentWinner,
  };

  const endPhase: GameState['phase'] =
    state.config.mode === 'single' || isTournamentWinner ? 'game_over' : 'round_over';

  let next: GameState = {
    ...state,
    players,
    phase: endPhase,
    roundSummary,
    pendingDrawCount: 0,
    pendingDrawType: null,
    pendingChallenge: null,
    pendingWildCard: null,
    pendingSwapPlayerIndex: null,
    drawnCardId: null,
    updatedAt: Date.now(),
  };

  next = appendLog(
    next,
    `${winner.name} gana la ronda ${state.roundNumber} (+${pointsEarned} pts).`,
    'win'
  );
  next = setBanner(next, `¡${winner.name} gana la ronda! +${pointsEarned} pts`, 'alert');

  return next;
}

export function createInitialGameState(
  config: GameConfig,
  existingPlayers?: Player[],
  roundNumber = 1,
  dealerIndex = 0,
  rng: () => number = Math.random
): GameState {
  const players: Player[] = config.players.map((cfg, idx) => ({
    ...cfg,
    botProfile: cfg.kind === 'cpu' ? (cfg.botProfile ?? 'soc') : undefined,
    hand: [],
    score: existingPlayers?.[idx]?.score ?? 0,
    calledUno: false,
    unoVulnerable: false,
    avatarIndex: idx,
    stats: existingPlayers?.[idx]?.stats ? { ...existingPlayers[idx].stats } : { ...EMPTY_STATS },
  }));

  let drawPile = shuffleCards(createOfficialDeck(), rng);

  for (let round = 0; round < 7; round++) {
    for (let p = 0; p < players.length; p++) {
      const card = drawPile.pop()!;
      players[p].hand.push(card);
    }
  }

  let firstCard: Card;
  while (true) {
    const candidate = drawPile.pop()!;
    if (candidate.value === 'wild4') {
      drawPile.unshift(candidate);
      drawPile = shuffleCards(drawPile, rng);
      continue;
    }
    firstCard = candidate;
    break;
  }

  const firstPlayerIndex = getNextPlayerIndex(dealerIndex, players.length, 1, 1);

  let state: GameState = {
    config,
    players,
    drawPile,
    discardPile: [firstCard],
    activeColor: firstCard.color === 'wild' ? 'blue' : firstCard.color,
    currentPlayerIndex: firstPlayerIndex,
    direction: 1,
    phase: 'playing',
    roundNumber,
    dealerIndex,
    pendingDrawCount: 0,
    pendingDrawType: null,
    pendingChallenge: null,
    lastAuditReport: null,
    pendingWildCard: null,
    openingWildPick: false,
    drawnCardId: null,
    pendingSwapPlayerIndex: null,
    nextHumanIndex: null,
    resumePhaseAfterPass: 'playing',
    lastPlayedByIndex: null,
    banner: null,
    activeTip: null,
    seq: 0,
    log: [],
    roundSummary: null,
    reshuffledFlag: 0,
    updatedAt: Date.now(),
  };

  state = appendLog(
    state,
    `Ronda ${roundNumber} iniciada. Carta inicial: ${getCardDisplayName(firstCard.value)}${
      firstCard.color !== 'wild' ? ` ${PROTOCOL_META[firstCard.color].label}` : ''
    }.`,
    'system',
    firstCard.color
  );
  state = maybeSetTip(state, firstCard, firstCard.color);

  if (firstCard.value === 'skip') {
    const skipped = state.players[firstPlayerIndex];
    const nextIdx = getNextPlayerIndex(firstPlayerIndex, players.length, 1, 1);
    state = appendLog(state, `DROP inicial: ${skipped.name} pierde el primer turno.`, 'attack', firstCard.color);
    state = setBanner(state, `DROP inicial · ${skipped.name} salta`, firstCard.color);
    state = transitionTurn(state, nextIdx, 'playing', true);
  } else if (firstCard.value === 'reverse') {
    state.direction = -1;
    if (players.length === 2) {
      const skipped = state.players[firstPlayerIndex];
      const nextIdx = getNextPlayerIndex(firstPlayerIndex, players.length, -1, 1);
      state = appendLog(state, `REVERSE PROXY inicial (2J): ${skipped.name} salta turno.`, 'attack', firstCard.color);
      state = setBanner(state, `REVERSE PROXY inicial · Salta ${skipped.name}`, firstCard.color);
      state = transitionTurn(state, nextIdx, 'playing', true);
    } else {
      state = appendLog(state, `REVERSE PROXY inicial: sentido antihorario.`, 'system', firstCard.color);
      state = setBanner(state, `Sentido antihorario`, firstCard.color);
      state = transitionTurn(state, dealerIndex, 'playing', true);
    }
  } else if (firstCard.value === 'draw2') {
    const victim = state.players[firstPlayerIndex];
    if (config.stacking) {
      state.pendingDrawCount = 2;
      state.pendingDrawType = 'draw2';
      state = appendLog(state, `SYN FLOOD +2 inicial: ${victim.name} debe robar 2 o encadenar.`, 'attack', firstCard.color);
      state = setBanner(state, `SYN FLOOD +2 inicial · ${victim.name}`, firstCard.color);
    } else {
      const drawnRes = drawCardsForPlayer(state, firstPlayerIndex, 2, rng);
      state = drawnRes.state;
      const nextIdx = getNextPlayerIndex(firstPlayerIndex, players.length, 1, 1);
      state = appendLog(state, `SYN FLOOD +2 inicial: ${victim.name} roba 2 y pierde turno.`, 'attack', firstCard.color);
      state = setBanner(state, `${victim.name} roba 2 (inicio)`, firstCard.color);
      state = transitionTurn(state, nextIdx, 'playing', true);
    }
  } else if (firstCard.value === 'wild') {
    const starter = state.players[firstPlayerIndex];
    if (starter.kind === 'human') {
      state.phase = 'awaiting_wild_color';
      state.openingWildPick = true;
      state = setBanner(state, `NAT inicial: ${starter.name} elige el color`, 'wild');
    } else {
      const chosen = pickBestColorForAi(starter.hand, rng);
      state.activeColor = chosen;
      state = appendLog(state, `NAT inicial: ${starter.name} elige ${colorNameEs(chosen)}.`, 'system', chosen);
      state = setBanner(state, `Color activo: ${colorNameEs(chosen)}`, chosen);
    }
  } else {
    state = setBanner(state, `Turno de ${state.players[state.currentPlayerIndex].name}`, state.activeColor);
  }

  return state;
}

export function startNextRound(state: GameState, rng: () => number = Math.random): GameState {
  const nextDealer = (state.dealerIndex + 1) % state.players.length;
  return createInitialGameState(
    state.config,
    state.players,
    state.roundNumber + 1,
    nextDealer,
    rng
  );
}

export function callUno(state: GameState, playerIndex: number): GameState {
  const player = state.players[playerIndex];
  if (!player) return state;
  if (player.hand.length > 2) return state;
  if (player.calledUno && !player.unoVulnerable) return state;

  const players = state.players.map((p, idx) =>
    idx === playerIndex ? { ...p, calledUno: true, unoVulnerable: false } : p
  );

  let next: GameState = { ...state, players, updatedAt: Date.now() };
  next = appendLog(next, `¡${player.name} canta ¡UNO! (¡ROOT!)`, 'uno', state.activeColor);
  next = setBanner(next, `¡${player.name}: UNO / ROOT!`, 'alert');
  return next;
}

export function catchUno(
  state: GameState,
  targetIndex: number,
  catcherIndex: number,
  rng: () => number = Math.random
): { state: GameState; caught: boolean } {
  const target = state.players[targetIndex];
  const catcher = state.players[catcherIndex];
  if (!target || !catcher || targetIndex === catcherIndex) {
    return { state, caught: false };
  }
  if (!target.unoVulnerable || target.hand.length !== 1) {
    return { state, caught: false };
  }

  let players = state.players.map((p, idx) =>
    idx === targetIndex ? { ...p, unoVulnerable: false, calledUno: false } : p
  );
  players = updatePlayerStats(players, catcherIndex, (st) => ({
    ...st,
    catchesMade: st.catchesMade + 1,
  }));

  let next: GameState = { ...state, players };
  const res = drawCardsForPlayer(next, targetIndex, 2, rng);
  next = res.state;
  next = appendLog(
    next,
    `¡PILLADO! ${catcher.name} descubrió a ${target.name} sin cantar UNO (+2 cartas).`,
    'attack',
    'red'
  );
  next = setBanner(next, `¡PILLADO! ${target.name} roba 2`, 'alert');
  return { state: next, caught: true };
}

export function playCard(
  state: GameState,
  playerIndex: number,
  cardId: string,
  options?: {
    chosenColor?: CardColor;
    swapTargetIndex?: number;
    autoCallUno?: boolean;
  },
  rng: () => number = Math.random
): { state: GameState; played: boolean } {
  if (playerIndex !== state.currentPlayerIndex) return { state, played: false };
  if (state.phase !== 'playing' && state.phase !== 'awaiting_drawn_play') {
    return { state, played: false };
  }

  const player = state.players[playerIndex];
  const card = player.hand.find((c) => c.id === cardId);
  if (!card) return { state, played: false };
  if (!isCardPlayable(card, state)) return { state, played: false };

  const wasStacking =
    state.pendingDrawCount > 0 &&
    ((state.pendingDrawType === 'draw2' && card.value === 'draw2') ||
      (state.pendingDrawType === 'wild4' && card.value === 'wild4'));

  if (isWildCard(card) && !options?.chosenColor) {
    const previousColor = state.activeColor;
    const newHand = player.hand.filter((c) => c.id !== card.id);
    const evidenceCard = card.value === 'wild4' ? findColorEvidence(newHand, previousColor) : null;
    const attackerBluffed = Boolean(evidenceCard);

    let players = state.players.map((p, idx) =>
      idx === playerIndex
        ? {
            ...p,
            hand: newHand,
            unoVulnerable: newHand.length === 1 && !p.calledUno && !options?.autoCallUno,
            calledUno: newHand.length === 1 ? Boolean(p.calledUno || options?.autoCallUno) : false,
          }
        : p
    );
    if (wasStacking) {
      players = updatePlayerStats(players, playerIndex, (st) => ({
        ...st,
        attacksBlocked: st.attacksBlocked + 1,
        cardsDefended: st.cardsDefended + state.pendingDrawCount,
      }));
    }

    const next: GameState = {
      ...state,
      players,
      discardPile: [...state.discardPile, card],
      pendingWildCard: card,
      lastPlayedByIndex: playerIndex,
      phase: 'awaiting_wild_color',
      drawnCardId: null,
      updatedAt: Date.now(),
      pendingChallenge:
        card.value === 'wild4'
          ? {
              attackerIndex: playerIndex,
              defenderIndex: getNextPlayerIndex(playerIndex, state.players.length, state.direction, 1),
              previousColor,
              attackerBluffed,
              bluffEvidenceCard: evidenceCard,
              chosenColor: previousColor,
              drawCount: state.pendingDrawType === 'wild4' ? state.pendingDrawCount + 4 : 4,
            }
          : null,
    };

    return { state: next, played: true };
  }

  const previousColor = state.activeColor;
  const newHand = player.hand.filter((c) => c.id !== card.id);
  const evidenceCard = card.value === 'wild4' ? findColorEvidence(newHand, previousColor) : null;
  const attackerBluffed = Boolean(evidenceCard);
  const didCallUno = Boolean(player.calledUno || options?.autoCallUno);

  let players = state.players.map((p, idx) => {
    if (idx !== playerIndex) return p;
    return {
      ...p,
      hand: newHand,
      calledUno: newHand.length === 1 ? didCallUno : false,
      unoVulnerable: newHand.length === 1 ? !didCallUno : false,
    };
  });

  if (wasStacking) {
    players = updatePlayerStats(players, playerIndex, (st) => ({
      ...st,
      attacksBlocked: st.attacksBlocked + 1,
      cardsDefended: st.cardsDefended + state.pendingDrawCount,
    }));
  }

  let next: GameState = {
    ...state,
    players,
    discardPile: [...state.discardPile, card],
    lastPlayedByIndex: playerIndex,
    drawnCardId: null,
    updatedAt: Date.now(),
  };

  const chosenColor: CardColor =
    card.color === 'wild' ? (options?.chosenColor ?? 'blue') : card.color;
  next.activeColor = chosenColor;

  if (card.color === 'wild') {
    next = appendLog(
      next,
      `${player.name} juega ${getCardDisplayName(card.value)} y cambia a ${colorNameEs(chosenColor)}.`,
      'attack',
      chosenColor
    );
  } else {
    next = appendLog(
      next,
      `${player.name} juega ${getCardDisplayName(card.value)} ${PROTOCOL_META[chosenColor].label}.`,
      card.value === 'skip' || card.value === 'reverse' || card.value === 'draw2' ? 'attack' : 'play',
      chosenColor
    );
  }

  next = maybeSetTip(next, card, chosenColor);

  if (newHand.length === 1 && didCallUno) {
    next = appendLog(next, `¡${player.name} canta ¡UNO!`, 'uno', chosenColor);
  }

  if (newHand.length === 0) {
    return { state: finalizeRound(next, playerIndex), played: true };
  }

  return {
    state: applyCardEffect(
      next,
      playerIndex,
      card,
      chosenColor,
      attackerBluffed,
      evidenceCard,
      previousColor,
      options?.swapTargetIndex,
      rng
    ),
    played: true,
  };
}

export function selectWildColor(
  state: GameState,
  chosenColor: CardColor,
  rng: () => number = Math.random
): GameState {
  if (state.phase !== 'awaiting_wild_color') return state;

  if (state.openingWildPick) {
    const starter = state.players[state.currentPlayerIndex];
    let next: GameState = {
      ...state,
      activeColor: chosenColor,
      openingWildPick: false,
      phase: 'playing',
      updatedAt: Date.now(),
    };
    next = appendLog(
      next,
      `NAT inicial: ${starter.name} elige ${colorNameEs(chosenColor)}.`,
      'system',
      chosenColor
    );
    next = setBanner(next, `Color inicial: ${colorNameEs(chosenColor)}`, chosenColor);
    return next;
  }

  const card = state.pendingWildCard;
  const attackerIndex = state.lastPlayedByIndex ?? state.currentPlayerIndex;
  const attacker = state.players[attackerIndex];
  if (!card) return { ...state, phase: 'playing', activeColor: chosenColor };

  const previousColor = state.pendingChallenge?.previousColor ?? state.activeColor;
  const attackerBluffed = state.pendingChallenge?.attackerBluffed ?? false;
  const evidenceCard = state.pendingChallenge?.bluffEvidenceCard ?? null;

  let next: GameState = {
    ...state,
    activeColor: chosenColor,
    pendingWildCard: null,
    updatedAt: Date.now(),
  };

  next = appendLog(
    next,
    `${attacker.name} juega ${getCardDisplayName(card.value)} y activa ${colorNameEs(chosenColor)}.`,
    'attack',
    chosenColor
  );
  next = maybeSetTip(next, card, chosenColor);

  if (attacker.hand.length === 0) {
    return finalizeRound(next, attackerIndex);
  }

  return applyCardEffect(
    next,
    attackerIndex,
    card,
    chosenColor,
    attackerBluffed,
    evidenceCard,
    previousColor,
    undefined,
    rng
  );
}

function applyCardEffect(
  state: GameState,
  playerIndex: number,
  card: Card,
  chosenColor: CardColor,
  attackerBluffed: boolean,
  evidenceCard: Card | null,
  previousColor: CardColor,
  swapTargetIndex?: number,
  _rng: () => number = Math.random
): GameState {
  const count = state.players.length;
  const nextIndex = getNextPlayerIndex(playerIndex, count, state.direction, 1);
  const skipIndex = getNextPlayerIndex(playerIndex, count, state.direction, 2);
  let next = state;

  if (card.value === 'skip') {
    const skipped = next.players[nextIndex];
    next = appendLog(next, `DROP: ${skipped.name} pierde el turno.`, 'attack', chosenColor);
    next = setBanner(next, `DROP · ${skipped.name} salta`, chosenColor);
    return transitionTurn(next, skipIndex, 'playing');
  }

  if (card.value === 'reverse') {
    const newDir: 1 | -1 = next.direction === 1 ? -1 : 1;
    next = { ...next, direction: newDir };

    if (count === 2) {
      next = appendLog(
        next,
        `REVERSE PROXY (2J): equivale a DROP, ${next.players[playerIndex].name} repite turno.`,
        'attack',
        chosenColor
      );
      next = setBanner(next, `REVERSE PROXY · Repite turno`, chosenColor);
      return transitionTurn(next, playerIndex, 'playing', true);
    }

    const revTarget = getNextPlayerIndex(playerIndex, count, newDir, 1);
    next = setBanner(
      next,
      `Sentido ${newDir === 1 ? 'horario' : 'antihorario'}`,
      chosenColor
    );
    return transitionTurn(next, revTarget, 'playing');
  }

  if (card.value === 'draw2') {
    const newPending = next.pendingDrawType === 'draw2' ? next.pendingDrawCount + 2 : 2;
    const victim = next.players[nextIndex];
    next = {
      ...next,
      pendingDrawCount: newPending,
      pendingDrawType: 'draw2',
      pendingChallenge: null,
    };

    if (next.config.stacking && victim.hand.some((c) => c.value === 'draw2')) {
      next = setBanner(next, `SYN FLOOD +${newPending} · ${victim.name} puede encadenar`, chosenColor);
      return transitionTurn(next, nextIndex, 'playing');
    }

    next = setBanner(next, `SYN FLOOD +${newPending} sobre ${victim.name}`, chosenColor);
    return transitionTurn(next, nextIndex, 'playing');
  }

  if (card.value === 'wild4') {
    const newPending = next.pendingDrawType === 'wild4' ? next.pendingDrawCount + 4 : 4;
    const victim = next.players[nextIndex];

    const challenge = {
      attackerIndex: playerIndex,
      defenderIndex: nextIndex,
      previousColor,
      attackerBluffed,
      bluffEvidenceCard: evidenceCard,
      chosenColor,
      drawCount: newPending,
    };

    next = {
      ...next,
      pendingDrawCount: newPending,
      pendingDrawType: 'wild4',
      pendingChallenge: challenge,
    };

    const victimCanStack = next.config.stacking && victim.hand.some((c) => c.value === 'wild4');
    if (victimCanStack && newPending > 4) {
      next = setBanner(next, `DDOS +${newPending} · ${victim.name} puede acumular`, chosenColor);
      return transitionTurn(next, nextIndex, 'playing');
    }

    if (newPending === 4) {
      next = setBanner(next, `DDOS +4 sobre ${victim.name} · ¿Auditar?`, 'alert');
      return transitionTurn(next, nextIndex, 'awaiting_challenge');
    }

    next = setBanner(next, `DDOS +${newPending} sobre ${victim.name}`, 'alert');
    return transitionTurn(next, nextIndex, 'playing');
  }

  if (card.value === 'wild') {
    next = setBanner(next, `NAT → ${colorNameEs(chosenColor)}`, chosenColor);
    return transitionTurn(next, nextIndex, 'playing');
  }

  if (next.config.rule70 && card.value === '7') {
    const actor = next.players[playerIndex];
    if (swapTargetIndex !== undefined && swapTargetIndex !== playerIndex) {
      next = executeSwapHands(next, playerIndex, swapTargetIndex);
      return transitionTurn(next, nextIndex, 'playing');
    }
    if (actor.kind === 'human') {
      next = setBanner(next, `Regla 7: elige rival para intercambiar mano`, chosenColor);
      return {
        ...next,
        phase: 'awaiting_swap_target',
        pendingSwapPlayerIndex: playerIndex,
      };
    }
  }

  if (next.config.rule70 && card.value === '0') {
    next = executeRotateHands(next);
    return transitionTurn(next, nextIndex, 'playing');
  }

  return transitionTurn(next, nextIndex, 'playing');
}

export function executeSwapHands(
  state: GameState,
  playerA: number,
  playerB: number
): GameState {
  if (playerA === playerB) return state;
  const handA = state.players[playerA].hand.slice();
  const handB = state.players[playerB].hand.slice();

  const players = state.players.map((p, idx) => {
    if (idx === playerA) {
      return { ...p, hand: handB, calledUno: false, unoVulnerable: handB.length === 1 };
    }
    if (idx === playerB) {
      return { ...p, hand: handA, calledUno: false, unoVulnerable: handA.length === 1 };
    }
    return p;
  });

  let next: GameState = {
    ...state,
    players,
    pendingSwapPlayerIndex: null,
    updatedAt: Date.now(),
  };

  next = appendLog(
    next,
    `Regla 7: ${players[playerA].name} intercambia mano con ${players[playerB].name}.`,
    'system',
    state.activeColor
  );
  next = setBanner(
    next,
    `Manos intercambiadas: ${players[playerA].name} ⇄ ${players[playerB].name}`,
    state.activeColor
  );
  return next;
}

export function chooseSwapTarget(state: GameState, targetIndex: number): GameState {
  if (state.phase !== 'awaiting_swap_target' || state.pendingSwapPlayerIndex === null) {
    return state;
  }
  const actorIndex = state.pendingSwapPlayerIndex;
  if (targetIndex === actorIndex || targetIndex < 0 || targetIndex >= state.players.length) {
    return state;
  }
  const swapped = executeSwapHands(state, actorIndex, targetIndex);
  const nextIndex = getNextPlayerIndex(actorIndex, swapped.players.length, swapped.direction, 1);
  return transitionTurn(swapped, nextIndex, 'playing');
}

export function executeRotateHands(state: GameState): GameState {
  const count = state.players.length;
  const oldHands = state.players.map((p) => p.hand.slice());

  const players = state.players.map((p, idx) => {
    const sourceIdx = (idx - state.direction + count) % count;
    const newHand = oldHands[sourceIdx];
    return {
      ...p,
      hand: newHand,
      calledUno: false,
      unoVulnerable: newHand.length === 1,
    };
  });

  let next: GameState = { ...state, players, updatedAt: Date.now() };
  next = appendLog(
    next,
    `Regla 0: todas las manos rotan en sentido ${state.direction === 1 ? 'horario' : 'antihorario'}.`,
    'system',
    state.activeColor
  );
  next = setBanner(next, `Rotación global de manos`, state.activeColor);
  return next;
}

/**
 * Resolves a pending DDOS +4 challenge, populating `lastAuditReport` with evidence
 * when the defender chooses to audit.
 */
export function resolveWild4Challenge(
  state: GameState,
  decision: 'accept' | 'challenge',
  rng: () => number = Math.random
): GameState {
  if (state.phase !== 'awaiting_challenge' || !state.pendingChallenge) return state;

  const {
    attackerIndex,
    defenderIndex,
    previousColor,
    attackerBluffed,
    bluffEvidenceCard,
    drawCount,
  } = state.pendingChallenge;
  const attacker = state.players[attackerIndex];
  const defender = state.players[defenderIndex];
  const afterDefenderIndex = getNextPlayerIndex(
    defenderIndex,
    state.players.length,
    state.direction,
    1
  );

  let next: GameState = {
    ...state,
    pendingChallenge: null,
    pendingDrawCount: 0,
    pendingDrawType: null,
  };

  if (decision === 'accept') {
    const res = drawCardsForPlayer(next, defenderIndex, drawCount, rng);
    next = res.state;
    next = appendLog(next, `${defender.name} acepta el DDOS y roba ${drawCount} cartas.`, 'attack', next.activeColor);
    next = setBanner(next, `${defender.name} roba ${drawCount}`, next.activeColor);
    return transitionTurn(next, afterDefenderIndex, 'playing');
  }

  // Record audit stats
  const reportId = next.seq + 1;
  const report: AuditReport = {
    id: reportId,
    attackerName: attacker.name,
    defenderName: defender.name,
    previousColor,
    wasBluff: attackerBluffed,
    evidenceCard: attackerBluffed ? (bluffEvidenceCard ?? null) : null,
    penaltyCards: attackerBluffed ? 4 : 6,
    penalizedName: attackerBluffed ? attacker.name : defender.name,
  };

  let players = updatePlayerStats(next.players, defenderIndex, (st) => ({
    ...st,
    auditsTotal: st.auditsTotal + 1,
    auditsCorrect: st.auditsCorrect + (attackerBluffed ? 1 : 0),
    attacksBlocked: st.attacksBlocked + (attackerBluffed ? 1 : 0),
    cardsDefended: st.cardsDefended + (attackerBluffed ? drawCount : 0),
  }));

  next = { ...next, players, seq: reportId, lastAuditReport: report };

  if (attackerBluffed) {
    const res = drawCardsForPlayer(next, attackerIndex, 4, rng);
    next = res.state;
    next = appendLog(
      next,
      `¡Auditoría exitosa! ${attacker.name} tenía ${PROTOCOL_META[previousColor].label} y roba 4.`,
      'uno',
      previousColor
    );
    next = setBanner(next, `¡TRAMPA DETECTADA! ${attacker.name} roba 4`, 'alert');
    return {
      ...next,
      phase: 'playing',
      updatedAt: Date.now(),
    };
  } else {
    const res = drawCardsForPlayer(next, defenderIndex, 6, rng);
    next = res.state;
    next = appendLog(
      next,
      `Auditoría fallida: ${attacker.name} jugó legal. ${defender.name} roba 6 y pierde turno.`,
      'attack',
      'red'
    );
    next = setBanner(next, `¡LEGAL! ${defender.name} roba 6`, 'red');
    return transitionTurn(next, afterDefenderIndex, 'playing');
  }
}

/**
 * Applies the outcome of an optional cybersecurity defense quiz against a pending draw attack.
 * - If `correct`: reduces penalty via `calculateMitigatedDraw` (+2 → 0, +4 → 2, +N → ceil(N/2)).
 * - If wrong: draws the full penalty.
 */
export function applyQuizMitigation(
  state: GameState,
  playerIndex: number,
  correct: boolean,
  rng: () => number = Math.random
): GameState {
  if (playerIndex !== state.currentPlayerIndex) return state;
  const originalPenalty = state.pendingDrawCount > 0 ? state.pendingDrawCount : 4;
  const player = state.players[playerIndex];
  const nextIndex = getNextPlayerIndex(playerIndex, state.players.length, state.direction, 1);

  const reducedPenalty = correct ? calculateMitigatedDraw(originalPenalty) : originalPenalty;
  const saved = originalPenalty - reducedPenalty;

  let players = updatePlayerStats(state.players, playerIndex, (st) => ({
    ...st,
    quizTotal: st.quizTotal + 1,
    quizCorrect: st.quizCorrect + (correct ? 1 : 0),
    attacksBlocked: st.attacksBlocked + (correct ? 1 : 0),
    cardsDefended: st.cardsDefended + saved,
  }));

  let next: GameState = {
    ...state,
    players,
    pendingDrawCount: 0,
    pendingDrawType: null,
    pendingChallenge: null,
    phase: 'playing',
  };

  if (reducedPenalty > 0) {
    const res = drawCardsForPlayer(next, playerIndex, reducedPenalty, rng);
    next = res.state;
  }

  if (correct) {
    next = appendLog(
      next,
      reducedPenalty === 0
        ? `¡Mitigación exitosa! ${player.name} bloqueó el ataque (+0 cartas).`
        : `¡Mitigación parcial! ${player.name} reduce el ataque de +${originalPenalty} a +${reducedPenalty}.`,
      'uno',
      'green'
    );
    next = setBanner(
      next,
      reducedPenalty === 0 ? `¡Ataque mitigado! 0 cartas` : `Mitigado: robas solo ${reducedPenalty}`,
      'green'
    );
    if (reducedPenalty === 0) {
      // Keep the defender's turn when attack is completely neutralized!
      return { ...next, updatedAt: Date.now() };
    }
    return transitionTurn(next, nextIndex, 'playing');
  }

  next = appendLog(
    next,
    `Respuesta incorrecta: ${player.name} recibe el ataque completo (+${reducedPenalty} cartas).`,
    'attack',
    'red'
  );
  next = setBanner(next, `${player.name} roba ${reducedPenalty}`, 'red');
  return transitionTurn(next, nextIndex, 'playing');
}

export function clearAuditReport(state: GameState): GameState {
  if (!state.lastAuditReport) return state;
  return { ...state, lastAuditReport: null };
}

export function clearActiveTip(state: GameState): GameState {
  if (!state.activeTip) return state;
  return { ...state, activeTip: null };
}

export function toggleColorblindSetting(state: GameState): GameState {
  return {
    ...state,
    config: { ...state.config, colorblindMode: !state.config.colorblindMode },
    updatedAt: Date.now(),
  };
}

export function drawFromDeck(
  state: GameState,
  playerIndex: number,
  rng: () => number = Math.random
): GameState {
  if (playerIndex !== state.currentPlayerIndex) return state;
  if (state.phase !== 'playing') return state;

  const player = state.players[playerIndex];
  const nextIndex = getNextPlayerIndex(playerIndex, state.players.length, state.direction, 1);

  if (state.pendingDrawCount > 0) {
    const penalty = state.pendingDrawCount;
    const res = drawCardsForPlayer(state, playerIndex, penalty, rng);
    let next: GameState = {
      ...res.state,
      pendingDrawCount: 0,
      pendingDrawType: null,
      pendingChallenge: null,
    };
    next = appendLog(
      next,
      `${player.name} absorbe el ataque y roba ${res.drawn.length} cartas.`,
      'attack',
      next.activeColor
    );
    next = setBanner(next, `${player.name} roba ${res.drawn.length}`, next.activeColor);
    return transitionTurn(next, nextIndex, 'playing');
  }

  if (state.config.drawRule === 'official') {
    const res = drawCardsForPlayer(state, playerIndex, 1, rng);
    let next = res.state;
    const card = res.drawn[0];
    if (!card) {
      next = appendLog(next, `${player.name} no pudo robar (mazo vacío).`, 'system');
      return transitionTurn(next, nextIndex, 'playing');
    }

    if (isCardPlayable(card, next)) {
      next = appendLog(next, `${player.name} roba 1 carta (jugable).`, 'draw');
      return {
        ...next,
        phase: 'awaiting_drawn_play',
        drawnCardId: card.id,
        updatedAt: Date.now(),
      };
    }

    next = appendLog(next, `${player.name} roba 1 carta y pasa.`, 'draw');
    return transitionTurn(next, nextIndex, 'playing');
  }

  let next = state;
  let totalDrawn = 0;
  let foundPlayable: Card | null = null;
  const maxSafety = 40;

  while (totalDrawn < maxSafety) {
    const res = drawCardsForPlayer(next, playerIndex, 1, rng);
    next = res.state;
    const card = res.drawn[0];
    if (!card) break;
    totalDrawn++;
    if (isCardPlayable(card, next)) {
      foundPlayable = card;
      break;
    }
  }

  if (foundPlayable) {
    next = appendLog(
      next,
      `${player.name} roba ${totalDrawn} carta${totalDrawn === 1 ? '' : 's'} hasta poder jugar.`,
      'draw'
    );
    return {
      ...next,
      phase: 'awaiting_drawn_play',
      drawnCardId: foundPlayable.id,
      updatedAt: Date.now(),
    };
  }

  next = appendLog(next, `${player.name} roba ${totalDrawn} y pasa (mazo agotado).`, 'draw');
  return transitionTurn(next, nextIndex, 'playing');
}

export function passAfterDraw(state: GameState, playerIndex: number): GameState {
  if (state.phase !== 'awaiting_drawn_play' || playerIndex !== state.currentPlayerIndex) {
    return state;
  }
  const player = state.players[playerIndex];
  const nextIndex = getNextPlayerIndex(playerIndex, state.players.length, state.direction, 1);
  const next = appendLog(state, `${player.name} guarda la carta robada y pasa.`, 'draw');
  return transitionTurn(next, nextIndex, 'playing');
}

export function confirmPassDevice(state: GameState): GameState {
  if (state.phase !== 'pass_device') return state;
  return {
    ...state,
    phase: state.resumePhaseAfterPass,
    nextHumanIndex: null,
    updatedAt: Date.now(),
  };
}

export interface AiMove {
  action: 'play' | 'draw' | 'pass' | 'challenge' | 'accept';
  cardId?: string;
  chosenColor?: CardColor;
  swapTargetIndex?: number;
  callUno?: boolean;
}

function getProfileParams(profile: BotProfile = 'soc') {
  switch (profile) {
    case 'rookie':
      return { forgetUnoChance: 0.48, attackWeight: 0.55, wildPenalty: 18, auditBase: 0.14 };
    case 'redteam':
      return { forgetUnoChance: 0.08, attackWeight: 1.45, wildPenalty: 38, auditBase: 0.42 };
    default:
      return { forgetUnoChance: 0.24, attackWeight: 1.0, wildPenalty: 30, auditBase: 0.28 };
  }
}

export function decideAiMove(state: GameState, rng: () => number = Math.random): AiMove {
  const idx = state.currentPlayerIndex;
  const player = state.players[idx];
  const params = getProfileParams(player.botProfile);

  if (state.phase === 'awaiting_challenge' && state.pendingChallenge) {
    const canStack = state.config.stacking && player.hand.some((c) => c.value === 'wild4');
    if (canStack) {
      const w4 = player.hand.find((c) => c.value === 'wild4')!;
      return {
        action: 'play',
        cardId: w4.id,
        chosenColor: pickBestColorForAi(
          player.hand.filter((c) => c.id !== w4.id),
          rng
        ),
        callUno: player.hand.length === 2 ? rng() > params.forgetUnoChance : false,
      };
    }

    const attacker = state.players[state.pendingChallenge.attackerIndex];
    const bluffSuspicion = attacker.hand.length >= 4 ? params.auditBase : params.auditBase * 0.45;
    if (rng() < bluffSuspicion) {
      return { action: 'challenge' };
    }
    return { action: 'accept' };
  }

  if (state.phase === 'awaiting_drawn_play' && state.drawnCardId) {
    const card = player.hand.find((c) => c.id === state.drawnCardId);
    if (card && isCardPlayable(card, state)) {
      const remaining = player.hand.filter((c) => c.id !== card.id);
      const chosenColor = isWildCard(card) ? pickBestColorForAi(remaining, rng) : undefined;
      const swapTargetIndex =
        state.config.rule70 && card.value === '7' ? pickBestSwapTarget(state, idx) : undefined;
      return {
        action: 'play',
        cardId: card.id,
        chosenColor,
        swapTargetIndex,
        callUno: remaining.length === 1 ? rng() > params.forgetUnoChance : false,
      };
    }
    return { action: 'pass' };
  }

  const playable = getPlayableCards(player.hand, state);
  if (playable.length === 0) {
    return { action: 'draw' };
  }

  const nextIdx = getNextPlayerIndex(idx, state.players.length, state.direction, 1);
  const nextPlayer = state.players[nextIdx];
  const nextLowOnCards = nextPlayer.hand.length <= 3;
  const colorCounts = countColorsInHand(player.hand);

  let bestCard = playable[0];
  let bestScore = -Infinity;

  for (const card of playable) {
    let score = 0;

    if (card.color === 'wild') {
      score -= params.wildPenalty;
      if (card.value === 'wild4' && nextLowOnCards) {
        score += 38 * params.attackWeight;
      }
      if (card.value === 'wild' && player.hand.length === 2) {
        score += 18;
      }
    } else {
      score += colorCounts[card.color] * 8;
      if (card.color === state.activeColor) score += 5;
      const numeric = parseInt(card.value, 10);
      if (!Number.isNaN(numeric)) score += numeric * 0.4;
    }

    if (card.value === 'draw2') {
      score += (nextLowOnCards ? 36 : 12) * params.attackWeight;
      if (state.pendingDrawCount > 0) score += 60;
    } else if (card.value === 'skip') {
      score += (nextLowOnCards ? 30 : 10) * params.attackWeight;
    } else if (card.value === 'reverse') {
      score += (state.players.length === 2 && nextLowOnCards ? 30 : 9) * params.attackWeight;
    } else if (card.value === 'wild4' && state.pendingDrawCount > 0) {
      score += 65;
    }

    if (state.config.rule70 && card.value === '7') {
      const minRival = Math.min(
        ...state.players.filter((_, i) => i !== idx).map((p) => p.hand.length)
      );
      if (player.hand.length > minRival + 1) score += 28;
      else score -= 22;
    }

    score += rng() * (player.botProfile === 'rookie' ? 14 : 3);

    if (score > bestScore) {
      bestScore = score;
      bestCard = card;
    }
  }

  const remaining = player.hand.filter((c) => c.id !== bestCard.id);
  const chosenColor = isWildCard(bestCard) ? pickBestColorForAi(remaining, rng) : undefined;
  const swapTargetIndex =
    state.config.rule70 && bestCard.value === '7'
      ? pickBestSwapTarget(state, idx)
      : undefined;

  const callUno = remaining.length === 1 ? rng() > params.forgetUnoChance : false;

  return {
    action: 'play',
    cardId: bestCard.id,
    chosenColor,
    swapTargetIndex,
    callUno,
  };
}

function pickBestSwapTarget(state: GameState, selfIndex: number): number {
  let target = (selfIndex + 1) % state.players.length;
  let fewest = Infinity;
  for (let i = 0; i < state.players.length; i++) {
    if (i === selfIndex) continue;
    if (state.players[i].hand.length < fewest) {
      fewest = state.players[i].hand.length;
      target = i;
    }
  }
  return target;
}
