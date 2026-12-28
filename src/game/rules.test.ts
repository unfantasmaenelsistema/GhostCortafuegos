import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createOfficialDeck,
  getCardPoints,
  getHandPoints,
} from './deck';
import { calculateMitigatedDraw, pickQuizQuestion, QUIZ_BANK } from './education';
import {
  applyQuizMitigation,
  callUno,
  catchUno,
  chooseSwapTarget,
  createInitialGameState,
  decideAiMove,
  drawFromDeck,
  ensureDrawPile,
  executeRotateHands,
  executeSwapHands,
  isCardPlayable,
  playCard,
  resolveWild4Challenge,
  selectWildColor,
} from './rules';
import { ALL_COLORS, Card, EMPTY_STATS, GameConfig, GameState } from './types';

function makeConfig(overrides: Partial<GameConfig> = {}): GameConfig {
  return {
    players: [
      { id: 'p1', name: 'Alice', kind: 'human' },
      { id: 'p2', name: 'Bob', kind: 'cpu', botProfile: 'soc' },
      { id: 'p3', name: 'Carol', kind: 'cpu', botProfile: 'redteam' },
    ],
    mode: 'tournament',
    targetScore: 500,
    stacking: true,
    drawRule: 'official',
    rule70: false,
    learningMode: true,
    quizDefense: true,
    colorblindMode: false,
    botSpeed: 'normal',
    ...overrides,
  };
}

function customState(partial: Partial<GameState>): GameState {
  const base = createInitialGameState(makeConfig(), undefined, 1, 0, () => 0.12);
  return {
    ...base,
    ...partial,
  };
}

test('official deck has exact 108-card composition', () => {
  const deck = createOfficialDeck();
  assert.equal(deck.length, 108);

  const ids = new Set(deck.map((c) => c.id));
  assert.equal(ids.size, 108);

  for (const color of ALL_COLORS) {
    const colorCards = deck.filter((c) => c.color === color);
    assert.equal(colorCards.length, 25);

    assert.equal(colorCards.filter((c) => c.value === '0').length, 1);
    for (let n = 1; n <= 9; n++) {
      assert.equal(colorCards.filter((c) => c.value === String(n)).length, 2);
    }
    assert.equal(colorCards.filter((c) => c.value === 'skip').length, 2);
    assert.equal(colorCards.filter((c) => c.value === 'reverse').length, 2);
    assert.equal(colorCards.filter((c) => c.value === 'draw2').length, 2);
  }

  const wilds = deck.filter((c) => c.color === 'wild');
  assert.equal(wilds.length, 8);
  assert.equal(wilds.filter((c) => c.value === 'wild').length, 4);
  assert.equal(wilds.filter((c) => c.value === 'wild4').length, 4);
});

test('scoring matches official UNO rules', () => {
  assert.equal(getCardPoints({ id: '1', color: 'red', value: '0' }), 0);
  assert.equal(getCardPoints({ id: '2', color: 'blue', value: '9' }), 9);
  assert.equal(getCardPoints({ id: '3', color: 'green', value: 'skip' }), 20);
  assert.equal(getCardPoints({ id: '4', color: 'yellow', value: 'reverse' }), 20);
  assert.equal(getCardPoints({ id: '5', color: 'red', value: 'draw2' }), 20);
  assert.equal(getCardPoints({ id: '6', color: 'wild', value: 'wild' }), 50);
  assert.equal(getCardPoints({ id: '7', color: 'wild', value: 'wild4' }), 50);

  const hand: Card[] = [
    { id: 'a', color: 'red', value: '7' },
    { id: 'b', color: 'blue', value: 'skip' },
    { id: 'c', color: 'wild', value: 'wild4' },
  ];
  assert.equal(getHandPoints(hand), 77);
});

test('initial deal gives 7 cards each and never starts with DDOS +4', () => {
  for (let i = 0; i < 20; i++) {
    const rngSeed = (i * 0.047) % 1;
    let call = 0;
    const rng = () => ((rngSeed + ++call * 0.137) % 1);
    const state = createInitialGameState(makeConfig(), undefined, 1, 0, rng);
    const top = state.discardPile[state.discardPile.length - 1];
    assert.notEqual(top.value, 'wild4');

    const totalCards =
      state.drawPile.length +
      state.discardPile.length +
      state.players.reduce((sum, p) => sum + p.hand.length, 0);
    assert.equal(totalCards, 108);
  }
});

test('stacking allows +2 on +2 and +4 on +4, blocks mismatched cards', () => {
  const s = customState({
    config: makeConfig({ stacking: true }),
    discardPile: [{ id: 'd', color: 'red', value: 'draw2' }],
    activeColor: 'red',
    pendingDrawCount: 2,
    pendingDrawType: 'draw2',
  });

  assert.equal(isCardPlayable({ id: '1', color: 'blue', value: 'draw2' }, s), true);
  assert.equal(isCardPlayable({ id: '2', color: 'red', value: '5' }, s), false);
  assert.equal(isCardPlayable({ id: '3', color: 'wild', value: 'wild4' }, s), false);

  const s4 = customState({
    config: makeConfig({ stacking: true }),
    discardPile: [{ id: 'd', color: 'wild', value: 'wild4' }],
    activeColor: 'green',
    pendingDrawCount: 4,
    pendingDrawType: 'wild4',
  });
  assert.equal(isCardPlayable({ id: 'w4', color: 'wild', value: 'wild4' }, s4), true);
  assert.equal(isCardPlayable({ id: 'g2', color: 'green', value: 'draw2' }, s4), false);
});

test('in 2-player mode, REVERSE PROXY acts identically to DROP', () => {
  const revCard: Card = { id: 'r1', color: 'blue', value: 'reverse' };
  const state = customState({
    config: makeConfig({
      players: [
        { id: 'p1', name: 'Alice', kind: 'human' },
        { id: 'p2', name: 'Bob', kind: 'cpu', botProfile: 'soc' },
      ],
    }),
    players: [
      { id: 'p1', name: 'Alice', kind: 'human', hand: [revCard, { id: 'k', color: 'red', value: '1' }], score: 0, calledUno: false, unoVulnerable: false, avatarIndex: 0, stats: { ...EMPTY_STATS } },
      { id: 'p2', name: 'Bob', kind: 'cpu', botProfile: 'soc', hand: [{ id: 'x', color: 'blue', value: '2' }, { id: 'y', color: 'blue', value: '3' }], score: 0, calledUno: false, unoVulnerable: false, avatarIndex: 1, stats: { ...EMPTY_STATS } },
    ],
    discardPile: [{ id: 'd', color: 'blue', value: '5' }],
    activeColor: 'blue',
    currentPlayerIndex: 0,
    direction: 1,
    phase: 'playing',
  });

  const res = playCard(state, 0, 'r1');
  assert.equal(res.played, true);
  assert.equal(res.state.currentPlayerIndex, 0);
  assert.equal(res.state.direction, -1);
  assert.ok(res.state.activeTip?.title.includes('REVERSE PROXY'));
});

test('auto-reshuffle keeps only top discard card and restores draw pile', () => {
  const discard: Card[] = [
    { id: 'c1', color: 'red', value: '1' },
    { id: 'c2', color: 'blue', value: '2' },
    { id: 'c3', color: 'green', value: '3' },
    { id: 'top', color: 'yellow', value: '9' },
  ];
  const ensured = ensureDrawPile([], discard, 2, () => 0.5);
  assert.equal(ensured.reshuffled, true);
  assert.equal(ensured.discardPile.length, 1);
  assert.equal(ensured.discardPile[0].id, 'top');
  assert.equal(ensured.drawPile.length, 3);
});

test('official DDOS +4 audit populates evidence report and updates stats', () => {
  const basePlayers = [
    {
      id: 'p1',
      name: 'Alice',
      kind: 'human' as const,
      hand: [
        { id: 'w4', color: 'wild' as const, value: 'wild4' as const },
        { id: 'r5', color: 'red' as const, value: '5' as const },
      ],
      score: 0,
      calledUno: false,
      unoVulnerable: false,
      avatarIndex: 0,
      stats: { ...EMPTY_STATS },
    },
    {
      id: 'p2',
      name: 'Bob',
      kind: 'cpu' as const,
      botProfile: 'soc' as const,
      hand: [{ id: 'b1', color: 'blue' as const, value: '1' as const }, { id: 'b2', color: 'blue' as const, value: '2' as const }],
      score: 0,
      calledUno: false,
      unoVulnerable: false,
      avatarIndex: 1,
      stats: { ...EMPTY_STATS },
    },
  ];

  let bluffState = customState({
    config: makeConfig({ stacking: false }),
    players: basePlayers,
    discardPile: [{ id: 'd', color: 'red', value: '3' }],
    activeColor: 'red',
    currentPlayerIndex: 0,
    phase: 'playing',
  });

  bluffState = playCard(bluffState, 0, 'w4', { chosenColor: 'green' }).state;
  assert.equal(bluffState.phase, 'awaiting_challenge');
  assert.equal(bluffState.pendingChallenge?.bluffEvidenceCard?.id, 'r5');

  const afterBluffAudit = resolveWild4Challenge(bluffState, 'challenge');
  assert.equal(afterBluffAudit.players[0].hand.length, 5);
  assert.equal(afterBluffAudit.lastAuditReport?.wasBluff, true);
  assert.equal(afterBluffAudit.lastAuditReport?.evidenceCard?.id, 'r5');
  assert.equal(afterBluffAudit.players[1].stats.auditsCorrect, 1);
  assert.equal(afterBluffAudit.players[1].stats.cardsDefended, 4);

  // Legal case
  const legalPlayers = [
    {
      ...basePlayers[0],
      hand: [
        { id: 'w4', color: 'wild' as const, value: 'wild4' as const },
        { id: 'b9', color: 'blue' as const, value: '9' as const },
      ],
    },
    basePlayers[1],
  ];
  let legalState = customState({
    config: makeConfig({ stacking: false }),
    players: legalPlayers,
    discardPile: [{ id: 'd', color: 'red', value: '3' }],
    activeColor: 'red',
    currentPlayerIndex: 0,
    phase: 'playing',
  });
  legalState = playCard(legalState, 0, 'w4', { chosenColor: 'blue' }).state;
  const afterFailedAudit = resolveWild4Challenge(legalState, 'challenge');
  assert.equal(afterFailedAudit.players[1].hand.length, 8);
  assert.equal(afterFailedAudit.lastAuditReport?.wasBluff, false);
  assert.equal(afterFailedAudit.lastAuditReport?.evidenceCard, null);
});

test('cybersecurity quiz mitigation reduces draw penalty and tracks stats', () => {
  assert.equal(calculateMitigatedDraw(2), 0);
  assert.equal(calculateMitigatedDraw(4), 2);
  assert.equal(calculateMitigatedDraw(6), 3);
  assert.equal(calculateMitigatedDraw(8), 4);

  const q = pickQuizQuestion([], () => 0);
  assert.ok(QUIZ_BANK.some((item) => item.id === q.id));

  // Correct answer on +2 completely blocks attack and keeps player turn
  const s2 = customState({
    pendingDrawCount: 2,
    pendingDrawType: 'draw2',
    currentPlayerIndex: 0,
    phase: 'playing',
  });
  const mitigated2 = applyQuizMitigation(s2, 0, true);
  assert.equal(mitigated2.pendingDrawCount, 0);
  assert.equal(mitigated2.currentPlayerIndex, 0);
  assert.equal(mitigated2.players[0].stats.quizCorrect, 1);
  assert.equal(mitigated2.players[0].stats.cardsDefended, 2);

  // Correct answer on +4 halves to 2 cards and advances turn
  const s4 = customState({
    pendingDrawCount: 4,
    pendingDrawType: 'wild4',
    currentPlayerIndex: 0,
    phase: 'awaiting_challenge',
  });
  const beforeLen = s4.players[0].hand.length;
  const mitigated4 = applyQuizMitigation(s4, 0, true);
  assert.equal(mitigated4.players[0].hand.length, beforeLen + 2);
  assert.equal(mitigated4.players[0].stats.cardsDefended, 2);
});

test('UNO call and catch penalty (+2 cards) updates catchesMade stat', () => {
  const s = customState({
    players: [
      { id: 'p1', name: 'Alice', kind: 'human', hand: [{ id: 'a1', color: 'red', value: '1' }, { id: 'a2', color: 'red', value: '2' }], score: 0, calledUno: false, unoVulnerable: false, avatarIndex: 0, stats: { ...EMPTY_STATS } },
      { id: 'p2', name: 'Bob', kind: 'cpu', botProfile: 'rookie', hand: [{ id: 'b1', color: 'blue', value: '3' }, { id: 'b2', color: 'blue', value: '4' }], score: 0, calledUno: false, unoVulnerable: false, avatarIndex: 1, stats: { ...EMPTY_STATS } },
    ],
    discardPile: [{ id: 'd', color: 'red', value: '9' }],
    activeColor: 'red',
    currentPlayerIndex: 0,
    phase: 'playing',
  });

  const afterForgot = playCard(s, 0, 'a1').state;
  const caughtRes = catchUno(afterForgot, 0, 1);
  assert.equal(caughtRes.caught, true);
  assert.equal(caughtRes.state.players[0].hand.length, 3);
  assert.equal(caughtRes.state.players[1].stats.catchesMade, 1);

  const called = callUno(s, 0);
  const afterSafe = playCard(called, 0, 'a1').state;
  assert.equal(catchUno(afterSafe, 0, 1).caught, false);
});

test('Rule 7-0 swaps and rotates hands accurately', () => {
  const s = customState({
    config: makeConfig({ rule70: true }),
    players: [
      { id: 'p1', name: 'A', kind: 'human', hand: [{ id: 'a1', color: 'red', value: '7' }, { id: 'a2', color: 'red', value: '2' }], score: 0, calledUno: false, unoVulnerable: false, avatarIndex: 0, stats: { ...EMPTY_STATS } },
      { id: 'p2', name: 'B', kind: 'cpu', hand: [{ id: 'b1', color: 'blue', value: '5' }], score: 0, calledUno: false, unoVulnerable: false, avatarIndex: 1, stats: { ...EMPTY_STATS } },
      { id: 'p3', name: 'C', kind: 'cpu', hand: [{ id: 'c1', color: 'green', value: '8' }, { id: 'c2', color: 'green', value: '9' }, { id: 'c3', color: 'yellow', value: '1' }], score: 0, calledUno: false, unoVulnerable: false, avatarIndex: 2, stats: { ...EMPTY_STATS } },
    ],
    discardPile: [{ id: 'd', color: 'red', value: '4' }],
    activeColor: 'red',
    currentPlayerIndex: 0,
    direction: 1,
    phase: 'playing',
  });

  const afterPlay7 = playCard(s, 0, 'a1').state;
  const afterSwap = chooseSwapTarget(afterPlay7, 2);
  assert.equal(afterSwap.players[0].hand.length, 3);
  assert.equal(afterSwap.players[2].hand.length, 1);

  const direct = executeSwapHands(s, 0, 1);
  assert.equal(direct.players[0].hand.length, 1);
  assert.equal(direct.players[1].hand.length, 2);

  const rotated = executeRotateHands(s);
  assert.equal(rotated.players[1].hand.length, 2);
  assert.equal(rotated.players[2].hand.length, 1);
  assert.equal(rotated.players[0].hand.length, 3);
});

test('wild color selection, bot profiles, and official draw rule work cleanly', () => {
  const s = customState({
    players: [
      { id: 'p1', name: 'A', kind: 'human', hand: [{ id: 'w1', color: 'wild', value: 'wild' }, { id: 'y1', color: 'yellow', value: '2' }], score: 0, calledUno: false, unoVulnerable: false, avatarIndex: 0, stats: { ...EMPTY_STATS } },
      { id: 'p2', name: 'B', kind: 'cpu', botProfile: 'redteam', hand: [{ id: 'y2', color: 'yellow', value: '5' }, { id: 'y3', color: 'yellow', value: '6' }], score: 0, calledUno: false, unoVulnerable: false, avatarIndex: 1, stats: { ...EMPTY_STATS } },
    ],
    discardPile: [{ id: 'd', color: 'red', value: '1' }],
    activeColor: 'red',
    currentPlayerIndex: 0,
    phase: 'playing',
  });

  const pending = playCard(s, 0, 'w1').state;
  const resolved = selectWildColor(pending, 'yellow');
  assert.equal(resolved.activeColor, 'yellow');
  const aiMove = decideAiMove(resolved, () => 0.1);
  assert.equal(aiMove.action, 'play');

  const drawState = customState({
    config: makeConfig({ drawRule: 'official' }),
    drawPile: [{ id: 'draw-red-5', color: 'red', value: '5' }],
    discardPile: [{ id: 'd', color: 'red', value: '1' }],
    activeColor: 'red',
    currentPlayerIndex: 0,
    phase: 'playing',
  });
  const afterDraw = drawFromDeck(drawState, 0);
  assert.equal(afterDraw.phase, 'awaiting_drawn_play');
  assert.equal(afterDraw.drawnCardId, 'draw-red-5');
});
