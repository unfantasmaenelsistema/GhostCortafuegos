import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Eye,
  GraduationCap,
  History,
  Pause,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { QuizQuestion, pickQuizQuestion } from './game/education';
import {
  applyQuizMitigation,
  callUno,
  catchUno,
  chooseSwapTarget,
  clearActiveTip,
  clearAuditReport,
  confirmPassDevice,
  createInitialGameState,
  decideAiMove,
  drawFromDeck,
  getTopDiscard,
  isCardPlayable,
  passAfterDraw,
  playCard,
  resolveWild4Challenge,
  selectWildColor,
  startNextRound,
  toggleColorblindSetting,
} from './game/rules';
import { sound } from './game/sound';
import { clearSave, hasSavedGame, loadGame, saveGame } from './game/storage';
import {
  Card,
  CardColor,
  DEFAULT_CONFIG,
  GameConfig,
  GameState,
  PROTOCOL_META,
} from './game/types';
import { UnoCard, UnoCardBack } from './components/UnoCard';
import { RadialColorPicker } from './components/RadialColorPicker';
import { SetupModal } from './components/SetupModal';
import { TitleScreen } from './components/TitleScreen';
import { ActiveColorIndicator, OpponentSeat, SeatPosition } from './components/TableHUD';
import {
  AuditResultModal,
  ChallengeModal,
  PassDeviceModal,
  PauseModal,
  QuizDefenseModal,
  RulesModal,
  SummaryModal,
  SwapTargetModal,
} from './components/GameModals';

type Screen = 'title' | 'playing';
type FlyOrigin = 'top' | 'left' | 'right' | 'bottom';

function triggerPlaySound(card: Card | undefined, isAttack = false): void {
  if (!card) {
    sound.playCard();
    return;
  }
  if (card.value === 'skip') sound.playSkip();
  else if (card.value === 'reverse') sound.playReverse();
  else if (card.value === 'draw2') sound.playAttackAlarm(false);
  else if (card.value === 'wild4') sound.playAttackAlarm(true);
  else if (isAttack) sound.playAttackAlarm(false);
  else sound.playCard();
}

function getSeatOrigin(
  playerIdx: number,
  perspectiveIdx: number,
  playerCount: number
): FlyOrigin {
  if (playerIdx === perspectiveIdx) return 'bottom';
  const rel = (playerIdx - perspectiveIdx + playerCount) % playerCount;
  if (playerCount === 2) return 'top';
  if (playerCount === 3) return rel === 1 ? 'left' : 'right';
  if (rel === 1) return 'left';
  if (rel === 2) return 'top';
  return 'right';
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('title');
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [savedExists, setSavedExists] = useState<boolean>(() => hasSavedGame());
  const [lastConfig, setLastConfig] = useState<GameConfig>(DEFAULT_CONFIG);

  const [showSetup, setShowSetup] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [paused, setPaused] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [showScoreboard, setShowScoreboard] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => sound.isMuted());

  // Educational defense quiz modal state
  const [activeQuiz, setActiveQuiz] = useState<QuizQuestion | null>(null);
  const usedQuizIdsRef = useRef<string[]>([]);

  // Visual juice states
  const [discardAnimKey, setDiscardAnimKey] = useState(0);
  const [flyOrigin, setFlyOrigin] = useState<FlyOrigin>('bottom');
  const [shakeActive, setShakeActive] = useState(false);
  const shakeTimerRef = useRef<number | null>(null);

  const triggerShake = useCallback(() => {
    setShakeActive(false);
    if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    requestAnimationFrame(() => {
      setShakeActive(true);
      shakeTimerRef.current = window.setTimeout(() => setShakeActive(false), 280);
    });
  }, []);

  // Sync document.body.dataset.state
  useEffect(() => {
    if (screen === 'title') {
      document.body.dataset.state = 'title';
    } else if (paused) {
      document.body.dataset.state = 'paused';
    } else if (gameState && (gameState.phase === 'round_over' || gameState.phase === 'game_over')) {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [screen, paused, gameState]);

  // Persist active game automatically
  useEffect(() => {
    if (!gameState) return;
    if (gameState.phase === 'game_over') {
      clearSave();
      setSavedExists(false);
    } else {
      saveGame(gameState);
      setSavedExists(true);
    }
  }, [gameState]);

  const startMatch = useCallback((config: GameConfig) => {
    const initial = createInitialGameState(config);
    setLastConfig(config);
    setGameState(initial);
    setActiveQuiz(null);
    setShowSetup(false);
    setPaused(false);
    setScreen('playing');
    setFlyOrigin('top');
    setDiscardAnimKey((k) => k + 1);
    sound.playCard();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const handleQuickStart = useCallback(() => {
    startMatch(lastConfig);
  }, [lastConfig, startMatch]);

  const handleContinue = useCallback(() => {
    const loaded = loadGame();
    if (!loaded) {
      setSavedExists(false);
      return;
    }
    // Backfill newly introduced config fields for older saved games
    const migrated: GameState = {
      ...loaded,
      config: {
        ...DEFAULT_CONFIG,
        ...loaded.config,
      },
      lastAuditReport: loaded.lastAuditReport ?? null,
      activeTip: loaded.activeTip ?? null,
    };
    setLastConfig(migrated.config);
    setGameState(migrated);
    setActiveQuiz(null);
    setPaused(false);
    setScreen('playing');
    setDiscardAnimKey((k) => k + 1);
    sound.playSelect();
  }, []);

  const handleToggleMute = useCallback(() => {
    const nextMuted = sound.toggleMute();
    setMuted(nextMuted);
  }, []);

  // Support ?autostart=1
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startMatch(DEFAULT_CONFIG);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const perspectiveIndex = useMemo(() => {
    if (!gameState) return 0;
    const current = gameState.players[gameState.currentPlayerIndex];
    if (current.kind === 'human') return gameState.currentPlayerIndex;
    const firstHuman = gameState.players.findIndex((p) => p.kind === 'human');
    return firstHuman >= 0 ? firstHuman : 0;
  }, [gameState]);

  const handleCallUno = useCallback(() => {
    if (!gameState) return;
    const idx = perspectiveIndex;
    const player = gameState.players[idx];
    if (!player || player.hand.length > 2) return;
    if (player.calledUno && !player.unoVulnerable) return;
    sound.playUnoCall();
    setGameState((prev) => (prev ? callUno(prev, idx) : prev));
  }, [gameState, perspectiveIndex]);

  const handleToggleColorblind = useCallback(() => {
    sound.playSelect();
    setGameState((prev) => (prev ? toggleColorblindSetting(prev) : prev));
  }, []);

  const openDefenseQuiz = useCallback(() => {
    const q = pickQuizQuestion(usedQuizIdsRef.current);
    usedQuizIdsRef.current = [...usedQuizIdsRef.current.slice(-8), q.id];
    sound.playSelect();
    setActiveQuiz(q);
  }, []);

  const handleQuizFinish = useCallback(
    (correct: boolean) => {
      setActiveQuiz(null);
      if (correct) sound.playUnoCall();
      else {
        sound.playCaught();
        triggerShake();
      }
      setGameState((prev) =>
        prev ? applyQuizMitigation(prev, prev.currentPlayerIndex, correct) : prev
      );
    },
    [triggerShake]
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
        return;
      }

      if (screen === 'title') {
        if ((e.key === 'Enter' || e.key === ' ') && !showSetup && !showRules) {
          e.preventDefault();
          handleQuickStart();
        }
        return;
      }

      if (screen === 'playing') {
        if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
          if (showRules) {
            setShowRules(false);
          } else if (gameState?.lastAuditReport) {
            setGameState((prev) => (prev ? clearAuditReport(prev) : prev));
          } else if (
            !activeQuiz &&
            gameState &&
            gameState.phase !== 'round_over' &&
            gameState.phase !== 'game_over'
          ) {
            setPaused((p) => !p);
          }
          return;
        }
        if ((e.key === 'u' || e.key === 'U') && !paused && !activeQuiz) {
          handleCallUno();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    showSetup,
    showRules,
    paused,
    activeQuiz,
    gameState,
    handleQuickStart,
    handleToggleMute,
    handleCallUno,
  ]);

  // AI Bot turn automation (pauses gracefully during overlays, audit reports, or quizzes)
  useEffect(() => {
    if (screen !== 'playing' || paused || activeQuiz || !gameState) return;
    if (gameState.lastAuditReport) return;
    if (gameState.phase === 'round_over' || gameState.phase === 'game_over') return;
    if (gameState.phase === 'pass_device') return;
    if (gameState.phase === 'awaiting_wild_color' || gameState.phase === 'awaiting_swap_target') {
      return;
    }

    const activePlayer = gameState.players[gameState.currentPlayerIndex];
    if (!activePlayer || activePlayer.kind !== 'cpu') return;

    const anyBotVulnerable = gameState.players.some(
      (p) => p.kind === 'cpu' && p.unoVulnerable && p.hand.length === 1
    );
    const isFast = gameState.config.botSpeed === 'fast';
    const baseDelay = isFast ? 420 : 900;
    const delay = anyBotVulnerable ? (isFast ? 950 : 1450) : baseDelay;

    const timer = window.setTimeout(() => {
      setGameState((prev) => {
        if (!prev || prev.lastAuditReport) return prev;
        if (prev.players[prev.currentPlayerIndex].kind !== 'cpu') return prev;
        if (prev.phase === 'round_over' || prev.phase === 'game_over') return prev;

        const botIdx = prev.currentPlayerIndex;
        const move = decideAiMove(prev);

        if (move.action === 'challenge' || move.action === 'accept') {
          const next = resolveWild4Challenge(prev, move.action);
          if (move.action === 'challenge') {
            triggerShake();
            sound.playAttackAlarm(true);
          } else {
            sound.drawCard();
          }
          return next;
        }

        if (move.action === 'draw') {
          sound.drawCard();
          return drawFromDeck(prev, botIdx);
        }

        if (move.action === 'pass') {
          sound.playSelect();
          return passAfterDraw(prev, botIdx);
        }

        if (move.action === 'play' && move.cardId) {
          const playedCardObj = prev.players[botIdx].hand.find(
            (c) => c.id === move.cardId
          );
          const res = playCard(prev, botIdx, move.cardId, {
            chosenColor: move.chosenColor,
            swapTargetIndex: move.swapTargetIndex,
            autoCallUno: move.callUno,
          });
          if (res.played) {
            setFlyOrigin(getSeatOrigin(botIdx, perspectiveIndex, prev.players.length));
            setDiscardAnimKey((k) => k + 1);
            triggerPlaySound(playedCardObj);
            if (playedCardObj?.value === 'draw2' || playedCardObj?.value === 'wild4') {
              triggerShake();
            }
            if (res.state.phase === 'round_over' || res.state.phase === 'game_over') {
              sound.playVictory();
            } else if (move.callUno) {
              sound.playUnoCall();
            }
          }
          return res.state;
        }

        return prev;
      });
    }, delay);

    return () => window.clearTimeout(timer);
  }, [screen, paused, activeQuiz, gameState, perspectiveIndex, triggerShake]);

  // Human action handlers
  const handlePlayCard = (card: Card) => {
    if (!gameState || paused || activeQuiz) return;
    const playerIdx = gameState.currentPlayerIndex;
    if (playerIdx !== perspectiveIndex) return;
    if (gameState.phase !== 'playing' && gameState.phase !== 'awaiting_drawn_play') return;
    if (!isCardPlayable(card, gameState)) return;

    const res = playCard(gameState, playerIdx, card.id);
    if (!res.played) return;

    setFlyOrigin('bottom');
    setDiscardAnimKey((k) => k + 1);
    triggerPlaySound(card);
    if (card.value === 'draw2' || card.value === 'wild4') {
      triggerShake();
    }
    if (res.state.phase === 'round_over' || res.state.phase === 'game_over') {
      sound.playVictory();
    }
    setGameState(res.state);
  };

  const handleDrawClick = () => {
    if (!gameState || paused || activeQuiz) return;
    if (gameState.currentPlayerIndex !== perspectiveIndex) return;
    if (gameState.phase !== 'playing') return;
    sound.drawCard();
    if (gameState.pendingDrawCount > 0) {
      triggerShake();
    }
    setGameState(drawFromDeck(gameState, perspectiveIndex));
  };

  const handlePassAfterDraw = () => {
    if (!gameState || paused) return;
    sound.playSelect();
    setGameState(passAfterDraw(gameState, perspectiveIndex));
  };

  const handlePickWildColor = (color: CardColor) => {
    if (!gameState) return;
    sound.playSelect();
    const next = selectWildColor(gameState, color);
    if (next.phase === 'round_over' || next.phase === 'game_over') {
      sound.playVictory();
    }
    setGameState(next);
  };

  const handleChallengeDecision = (decision: 'accept' | 'challenge') => {
    if (!gameState) return;
    const next = resolveWild4Challenge(gameState, decision);
    if (decision === 'challenge') {
      sound.playAttackAlarm(true);
      triggerShake();
    } else {
      sound.drawCard();
    }
    setGameState(next);
  };

  const handleStackWild4FromChallenge = () => {
    if (!gameState) return;
    const defender = gameState.players[gameState.currentPlayerIndex];
    const w4 = defender.hand.find((c) => c.value === 'wild4');
    if (!w4) return;
    const tempPlaying: GameState = { ...gameState, phase: 'playing' };
    const res = playCard(tempPlaying, gameState.currentPlayerIndex, w4.id);
    if (res.played) {
      setFlyOrigin('bottom');
      setDiscardAnimKey((k) => k + 1);
      sound.playAttackAlarm(true);
      triggerShake();
      setGameState(res.state);
    }
  };

  const handleCatchOpponent = (targetIndex: number) => {
    if (!gameState || paused) return;
    const res = catchUno(gameState, targetIndex, perspectiveIndex);
    if (res.caught) {
      sound.playCaught();
      triggerShake();
      setGameState(res.state);
    }
  };

  const handleChooseSwap = (targetIndex: number) => {
    if (!gameState) return;
    sound.playReverse();
    setGameState(chooseSwapTarget(gameState, targetIndex));
  };

  const handleNextRound = () => {
    if (!gameState) return;
    sound.playCard();
    setFlyOrigin('top');
    setDiscardAnimKey((k) => k + 1);
    setGameState(startNextRound(gameState));
  };

  const handleExitToTitle = () => {
    setPaused(false);
    setActiveQuiz(null);
    setScreen('title');
    setSavedExists(hasSavedGame());
  };

  /* ======================= TITLE SCREEN ======================= */
  if (screen === 'title' || !gameState) {
    return (
      <>
        <TitleScreen
          hasSave={savedExists}
          onQuickStart={handleQuickStart}
          onContinue={handleContinue}
          onOpenSetup={() => setShowSetup(true)}
          onOpenRules={() => setShowRules(true)}
        />
        {showSetup && (
          <SetupModal
            initialConfig={lastConfig}
            onStart={startMatch}
            onClose={() => setShowSetup(false)}
          />
        )}
        {showRules && (
          <RulesModal
            onClose={() => setShowRules(false)}
            colorblindMode={lastConfig.colorblindMode}
          />
        )}
      </>
    );
  }

  /* ======================= ACTIVE TABLE ======================= */
  const topDiscard = getTopDiscard(gameState);
  const activeMeta = PROTOCOL_META[gameState.activeColor];
  const colorblindMode = Boolean(gameState.config.colorblindMode);
  const viewer = gameState.players[perspectiveIndex];
  const isViewerTurn =
    gameState.currentPlayerIndex === perspectiveIndex &&
    (gameState.phase === 'playing' || gameState.phase === 'awaiting_drawn_play');

  const count = gameState.players.length;
  const opponents: Array<{
    index: number;
    player: (typeof gameState.players)[number];
    position: SeatPosition;
  }> = [];

  if (count === 2) {
    const oppIdx = (perspectiveIndex + 1) % 2;
    opponents.push({ index: oppIdx, player: gameState.players[oppIdx], position: 'top' });
  } else if (count === 3) {
    const leftIdx = (perspectiveIndex + 1) % 3;
    const rightIdx = (perspectiveIndex + 2) % 3;
    opponents.push({ index: leftIdx, player: gameState.players[leftIdx], position: 'left' });
    opponents.push({ index: rightIdx, player: gameState.players[rightIdx], position: 'right' });
  } else {
    const leftIdx = (perspectiveIndex + 1) % 4;
    const topIdx = (perspectiveIndex + 2) % 4;
    const rightIdx = (perspectiveIndex + 3) % 4;
    opponents.push({ index: leftIdx, player: gameState.players[leftIdx], position: 'left' });
    opponents.push({ index: topIdx, player: gameState.players[topIdx], position: 'top' });
    opponents.push({ index: rightIdx, player: gameState.players[rightIdx], position: 'right' });
  }

  const topOpp = opponents.find((o) => o.position === 'top');
  const leftOpp = opponents.find((o) => o.position === 'left');
  const rightOpp = opponents.find((o) => o.position === 'right');

  const drawnCard =
    gameState.phase === 'awaiting_drawn_play' && gameState.drawnCardId
      ? viewer.hand.find((c) => c.id === gameState.drawnCardId) ?? null
      : null;

  const handCount = viewer.hand.length;
  const fanOverlapPx =
    handCount <= 5 ? -10 : handCount <= 8 ? -24 : handCount <= 12 ? -36 : -48;
  const maxTiltDeg = Math.min(20, Math.max(0, handCount * 1.9));

  const canCallUno =
    viewer.hand.length <= 2 && (!viewer.calledUno || viewer.unoVulnerable);
  const viewerNeedsUnoUrgently = viewer.hand.length === 1 && viewer.unoVulnerable;

  const viewerHasPlayable = isViewerTurn
    ? viewer.hand.some((c) => isCardPlayable(c, gameState))
    : false;

  const showPendingQuizButton =
    isViewerTurn &&
    gameState.phase === 'playing' &&
    gameState.pendingDrawCount > 0 &&
    Boolean(gameState.config.quizDefense);

  const canStackFromChallenge =
    gameState.phase === 'awaiting_challenge' &&
    gameState.config.stacking &&
    gameState.players[gameState.currentPlayerIndex].hand.some((c) => c.value === 'wild4');

  const isPassHidden = gameState.phase === 'pass_device';
  const flyAnimClass = `animate-fly-${flyOrigin}`;

  return (
    <div
      className={`relative h-full w-full cyber-table-surface flex flex-col justify-between overflow-hidden select-none ${
        shakeActive ? 'animate-table-shake' : ''
      }`}
    >
      {/* Dynamic central halo tinted by active color/protocol */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] sm:w-[700px] sm:h-[700px] rounded-full transition-colors duration-500"
        style={{
          background: `radial-gradient(circle, ${activeMeta.glowRgba} 0%, rgba(7, 12, 22, 0) 68%)`,
        }}
      />

      {/* ========== COMPACT TOP HUD BAR ========== */}
      <div className="relative z-20 flex items-center justify-between gap-2 px-3 sm:px-5 pt-3 pb-1 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display italic font-extrabold text-lg sm:text-xl tracking-wide text-slate-100 whitespace-nowrap shrink-0">
            FIREWALL <span className="text-amber-300">UNO</span>
          </span>
          <span className="hidden sm:inline text-slate-600" aria-hidden="true">
            |
          </span>
          <span className="hidden md:inline text-xs font-mono text-slate-400 whitespace-nowrap tabular-nums">
            {gameState.config.mode === 'tournament'
              ? `Ronda ${gameState.roundNumber} · Meta 500 pts`
              : `Ronda única`}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {gameState.config.mode === 'tournament' && (
            <button
              type="button"
              onClick={() => setShowScoreboard((s) => !s)}
              aria-label="Tabla de puntuación"
              title="Tabla de puntuación"
              className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                showScoreboard
                  ? 'bg-amber-400/20 border-amber-400/70 text-amber-200'
                  : 'bg-slate-900/90 border-slate-700/80 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Trophy className="w-4 h-4" />
              <span className="hidden sm:inline">Puntos</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowLog((s) => !s)}
            aria-label="Registro de jugadas"
            title="Registro de jugadas"
            className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              showLog
                ? 'bg-blue-500/20 border-blue-400/70 text-blue-200'
                : 'bg-slate-900/90 border-slate-700/80 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <History className="w-4 h-4" />
            <span className="hidden sm:inline">Jugadas</span>
          </button>

          <button
            type="button"
            onClick={handleToggleColorblind}
            aria-label={colorblindMode ? 'Desactivar símbolos daltónicos' : 'Activar símbolos daltónicos'}
            title="Modo para daltónicos (▲ ■ ◆ ●)"
            className={`p-2 rounded-lg border transition-colors cursor-pointer ${
              colorblindMode
                ? 'bg-amber-400/20 border-amber-400/70 text-amber-200'
                : 'bg-slate-900/90 border-slate-700/80 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Eye className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowRules(true)}
            aria-label="Reglas y enciclopedia"
            title="Reglas y enciclopedia"
            className="p-2 rounded-lg bg-slate-900/90 border border-slate-700/80 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
            title={muted ? 'Activar sonido (M)' : 'Silenciar sonido (M)'}
            className="p-2 rounded-lg bg-slate-900/90 border border-slate-700/80 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setPaused(true)}
            aria-label="Pausar juego"
            title="Pausa (Esc)"
            className="p-2 rounded-lg bg-slate-900/90 border border-slate-700/80 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Collapsible compact Scoreboard drawer */}
      {showScoreboard && gameState.config.mode === 'tournament' && (
        <div
          className="fixed right-3 top-14 z-30 w-64 rounded-xl bg-[#0f172a]/96 border border-slate-700/90 shadow-2xl p-3"
          role="region"
          aria-label="Marcador del torneo"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-300 pb-2 border-b border-slate-800">
            <span>Torneo (500 pts)</span>
            <span className="font-mono text-slate-500">R{gameState.roundNumber}</span>
          </div>
          <ul className="mt-2 space-y-1.5 text-xs font-mono tabular-nums">
            {[...gameState.players]
              .sort((a, b) => b.score - a.score)
              .map((p) => (
                <li key={p.id} className="flex items-center justify-between text-slate-200">
                  <span className="font-sans truncate pr-2">{p.name}</span>
                  <span className="text-amber-300 font-bold">{p.score}</span>
                </li>
              ))}
          </ul>
        </div>
      )}

      {/* Collapsible compact Play Log drawer */}
      {showLog && (
        <div
          className="fixed left-3 top-14 z-30 w-72 max-h-64 overflow-y-auto cyber-scroll rounded-xl bg-[#0f172a]/96 border border-slate-700/90 shadow-2xl p-3"
          role="region"
          aria-label="Últimas jugadas"
        >
          <div className="text-xs font-semibold text-slate-300 pb-2 border-b border-slate-800">
            Últimas jugadas
          </div>
          <ul className="mt-2 space-y-1.5 text-[11px] leading-snug text-slate-300">
            {gameState.log.slice(0, 10).map((entry) => (
              <li key={entry.id} className="border-b border-slate-800/50 pb-1 last:border-b-0">
                <span
                  className={
                    entry.kind === 'uno' || entry.kind === 'win'
                      ? 'text-amber-300 font-semibold'
                      : entry.kind === 'attack'
                        ? 'text-red-300'
                        : 'text-slate-300'
                  }
                >
                  {entry.text}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ========== MIDDLE TABLE AREA ========== */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-between min-h-0 px-2 sm:px-6 py-1">
        {/* Mobile: Single clean horizontal row of compact opponent plaques (prevents overlap) */}
        {!isPassHidden && opponents.length > 0 && (
          <div className="flex sm:hidden w-full items-start justify-center gap-1.5 pt-1 pb-1 shrink-0">
            {opponents.map((opp) => (
              <OpponentSeat
                key={opp.player.id}
                player={opp.player}
                playerIndex={opp.index}
                isActive={gameState.currentPlayerIndex === opp.index}
                position={opp.position}
                showScore={gameState.config.mode === 'tournament'}
                canCatch={true}
                onCatch={handleCatchOpponent}
                activeColorHex={activeMeta.lightHex}
                compact={true}
              />
            ))}
          </div>
        )}

        {/* Desktop: Top Opponent */}
        <div className="hidden sm:flex w-full justify-center min-h-[104px] items-start pt-1 shrink-0">
          {topOpp && !isPassHidden && (
            <OpponentSeat
              player={topOpp.player}
              playerIndex={topOpp.index}
              isActive={gameState.currentPlayerIndex === topOpp.index}
              position="top"
              showScore={gameState.config.mode === 'tournament'}
              canCatch={true}
              onCatch={handleCatchOpponent}
              activeColorHex={activeMeta.lightHex}
            />
          )}
        </div>

        {/* Center Row */}
        <div className="w-full max-w-6xl flex items-center justify-between gap-2 sm:gap-6 flex-1 min-h-0">
          {/* Left seat */}
          <div className="hidden sm:flex w-[168px] lg:w-[208px] justify-start shrink-0">
            {leftOpp && !isPassHidden && (
              <OpponentSeat
                player={leftOpp.player}
                playerIndex={leftOpp.index}
                isActive={gameState.currentPlayerIndex === leftOpp.index}
                position="left"
                showScore={gameState.config.mode === 'tournament'}
                canCatch={true}
                onCatch={handleCatchOpponent}
                activeColorHex={activeMeta.lightHex}
              />
            )}
          </div>

          {/* Central Hub */}
          <div className="relative flex-1 flex flex-col items-center justify-center min-h-0">
            {/* Desktop Event Banner slot (in-flow so it never overlaps top seat's cards) */}
            <div className="hidden sm:flex items-center justify-center min-h-[28px] mb-1">
              {gameState.banner && (
                <div
                  key={gameState.banner.id}
                  className="animate-banner-pop pointer-events-none whitespace-nowrap rounded-lg bg-[#0b1220]/95 border border-slate-600/80 px-3 py-1 text-xs font-semibold text-slate-100 shadow-lg"
                >
                  {gameState.banner.text}
                </div>
              )}
            </div>

            {/* Animated circular direction ring */}
            <div className="relative flex items-center justify-center w-[232px] h-[178px] sm:w-[348px] sm:h-[264px] lg:w-[390px] lg:h-[280px] shrink-0">
              <svg
                viewBox="0 0 320 320"
                aria-hidden="true"
                className={`pointer-events-none absolute w-[216px] h-[216px] sm:w-[318px] sm:h-[318px] opacity-80 ${
                  gameState.direction === 1 ? 'direction-orbit-cw' : 'direction-orbit-ccw'
                }`}
              >
                <defs>
                  <marker
                    id="dir-arrow"
                    viewBox="0 0 10 10"
                    refX="6"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill={activeMeta.lightHex} />
                  </marker>
                </defs>
                <circle
                  cx="160"
                  cy="160"
                  r="142"
                  fill="none"
                  stroke={activeMeta.lightHex}
                  strokeOpacity="0.24"
                  strokeWidth="1.5"
                  strokeDasharray="6 10"
                />
                <path
                  d={
                    gameState.direction === 1
                      ? 'M 62 62 A 142 142 0 0 1 258 62'
                      : 'M 258 62 A 142 142 0 0 0 62 62'
                  }
                  fill="none"
                  stroke={activeMeta.lightHex}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  markerEnd="url(#dir-arrow)"
                />
                <path
                  d={
                    gameState.direction === 1
                      ? 'M 258 258 A 142 142 0 0 1 62 258'
                      : 'M 62 258 A 142 142 0 0 0 258 258'
                  }
                  fill="none"
                  stroke={activeMeta.lightHex}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  markerEnd="url(#dir-arrow)"
                />
              </svg>

              {/* Draw Deck & Discard Pile */}
              <div className="relative z-10 flex items-center gap-5 sm:gap-8">
                <button
                  type="button"
                  onClick={handleDrawClick}
                  disabled={!isViewerTurn || gameState.phase !== 'playing'}
                  aria-label={
                    gameState.pendingDrawCount > 0
                      ? `Robar ${gameState.pendingDrawCount} cartas acumuladas`
                      : `Robar carta del mazo (${gameState.drawPile.length} restantes)`
                  }
                  className={`group flex flex-col items-center rounded-xl transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    isViewerTurn && gameState.phase === 'playing'
                      ? 'cursor-pointer hover:-translate-y-1.5 active:translate-y-0'
                      : 'cursor-default opacity-90'
                  }`}
                >
                  <span
                    className={`relative inline-flex rounded-xl ${
                      isViewerTurn &&
                      gameState.phase === 'playing' &&
                      (!viewerHasPlayable || gameState.pendingDrawCount > 0)
                        ? 'ring-2 ring-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.5)]'
                        : ''
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 rounded-xl bg-slate-300/65 translate-x-1.5 translate-y-1.5"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 rounded-xl bg-slate-200/85 translate-x-0.5 translate-y-0.5"
                    />
                    <UnoCardBack size="md" className="relative" />
                  </span>
                  <span
                    className={`mt-2.5 block text-center font-mono text-[11px] font-bold tabular-nums ${
                      gameState.pendingDrawCount > 0 ? 'text-amber-300' : 'text-slate-200'
                    }`}
                  >
                    {gameState.pendingDrawCount > 0
                      ? `Robar +${gameState.pendingDrawCount}`
                      : `Mazo (${gameState.drawPile.length})`}
                  </span>
                </button>

                {/* Discard pile with seat-directional flying card animation */}
                <div className="relative flex flex-col items-center">
                  <div className="relative">
                    {gameState.discardPile.length > 1 && (
                      <div
                        aria-hidden="true"
                        className="absolute top-0 left-0 opacity-60 pointer-events-none"
                        style={{ transform: 'rotate(-7deg) translate(-6px, 3px)' }}
                      >
                        <UnoCard
                          card={gameState.discardPile[gameState.discardPile.length - 2]}
                          size="md"
                          colorblindMode={colorblindMode}
                        />
                      </div>
                    )}
                    <div
                      key={`${topDiscard.id}-${discardAnimKey}`}
                      className={`${flyAnimClass} relative z-10`}
                    >
                      <UnoCard
                        card={topDiscard}
                        size="md"
                        colorblindMode={colorblindMode}
                      />
                    </div>
                  </div>
                  <span className="mt-2.5 block text-center font-mono text-[11px] font-semibold text-slate-300">
                    Descarte
                  </span>
                </div>
              </div>
            </div>

            {/* Mobile event banner */}
            {gameState.banner && (
              <div
                key={`m-${gameState.banner.id}`}
                className="sm:hidden mt-1 whitespace-nowrap rounded-lg bg-[#0b1220]/95 border border-slate-600/80 px-3 py-1 text-[11px] font-semibold text-slate-100 shadow"
              >
                {gameState.banner.text}
              </div>
            )}

            {/* Active Protocol / Color + Direction indicator */}
            <div className="mt-2">
              <ActiveColorIndicator
                color={gameState.activeColor}
                direction={gameState.direction}
                colorblindMode={colorblindMode}
              />
            </div>

            {/* Educational micro-tip pill (Learning Mode) */}
            {gameState.config.learningMode && gameState.activeTip ? (
              <div
                key={gameState.activeTip.id}
                className="mt-1.5 max-w-lg w-full sm:w-auto flex items-center gap-2 rounded-lg bg-slate-900/95 border border-blue-500/45 px-2.5 sm:px-3 py-1 sm:py-1.5 text-[10px] sm:text-[11px] text-slate-200 shadow shrink-0"
                role="status"
              >
                <GraduationCap className="w-3.5 h-3.5 text-blue-300 shrink-0" />
                <span className="leading-tight sm:leading-snug line-clamp-2 sm:line-clamp-none">
                  <strong className="text-blue-200">{gameState.activeTip.title}:</strong>{' '}
                  {gameState.activeTip.text}
                </span>
                <button
                  type="button"
                  onClick={() => setGameState((prev) => (prev ? clearActiveTip(prev) : prev))}
                  aria-label="Cerrar consejo"
                  className="text-slate-500 hover:text-slate-200 shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              gameState.log[0] && (
                <p className="mt-1 max-w-md text-center text-xs text-slate-400 truncate px-2">
                  {gameState.log[0].text}
                </p>
              )
            )}
          </div>

          {/* Right seat */}
          <div className="hidden sm:flex w-[168px] lg:w-[208px] justify-end shrink-0">
            {rightOpp && !isPassHidden && (
              <OpponentSeat
                player={rightOpp.player}
                playerIndex={rightOpp.index}
                isActive={gameState.currentPlayerIndex === rightOpp.index}
                position="right"
                showScore={gameState.config.mode === 'tournament'}
                canCatch={true}
                onCatch={handleCatchOpponent}
                activeColorHex={activeMeta.lightHex}
              />
            )}
          </div>
        </div>
      </div>

      {/* ========== BOTTOM PLAYER HAND & ACTION DOCK ========== */}
      <div className="relative z-20 shrink-0 px-3 sm:px-6 pb-3 sm:pb-4 pt-1 flex flex-col items-center">
        {/* Quiz defense offer when facing pending +2 / stacked +4 */}
        {showPendingQuizButton && !isPassHidden && (
          <div className="mb-2 flex flex-wrap items-center justify-center gap-2.5 rounded-xl bg-[#0f172a] border border-blue-500/70 px-4 py-2 shadow-xl">
            <span className="text-xs sm:text-sm font-semibold text-slate-100">
              Ataque +{gameState.pendingDrawCount} pendiente
            </span>
            <button
              type="button"
              onClick={openDefenseQuiz}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs cursor-pointer whitespace-nowrap"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Mitigar con pregunta
            </button>
          </div>
        )}

        {/* Drawn playable prompt bar (Official draw rule) */}
        {drawnCard && isViewerTurn && gameState.phase === 'awaiting_drawn_play' && !isPassHidden && (
          <div className="mb-2 flex items-center gap-3 rounded-xl bg-[#0f172a] border border-amber-400/70 px-4 py-2 shadow-xl">
            <span className="text-xs sm:text-sm font-semibold text-slate-100">
              ¡La carta robada es jugable!
            </span>
            <button
              type="button"
              onClick={() => handlePlayCard(drawnCard)}
              className="px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-xs cursor-pointer whitespace-nowrap"
            >
              Jugar ahora
            </button>
            <button
              type="button"
              onClick={handlePassAfterDraw}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs cursor-pointer whitespace-nowrap"
            >
              Pasar
            </button>
          </div>
        )}

        {/* Turn status row + Player Info + ¡UNO! button */}
        <div className="w-full max-w-5xl flex items-center justify-between gap-3 mb-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-sm sm:text-base font-bold text-slate-100 truncate">
              {viewer.name}
            </span>
            <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
              {viewer.hand.length} carta{viewer.hand.length === 1 ? '' : 's'}
              {gameState.config.mode === 'tournament' ? ` · ${viewer.score} pts` : ''}
            </span>
            {isViewerTurn ? (
              <span className="font-mono text-xs font-bold text-amber-300 whitespace-nowrap shrink-0">
                · TU TURNO
              </span>
            ) : (
              <span className="hidden sm:inline font-mono text-xs text-slate-400 truncate">
                · Esperando a {gameState.players[gameState.currentPlayerIndex].name}…
              </span>
            )}
          </div>

          <div className="relative shrink-0">
            {canCallUno && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full bg-red-500 animate-uno-ring"
              />
            )}
            <button
              type="button"
              onClick={handleCallUno}
              disabled={!canCallUno}
              aria-label="Cantar ¡UNO! (tecla U)"
              className={`relative px-5 sm:px-6 py-2 rounded-full font-display font-extrabold italic text-base sm:text-lg tracking-wider border-2 transition-all duration-150 whitespace-nowrap ${
                canCallUno
                  ? viewerNeedsUnoUrgently
                    ? 'bg-red-600 hover:bg-red-500 border-amber-300 text-amber-200 shadow-[0_0_24px_rgba(239,68,68,0.8)] cursor-pointer scale-105'
                    : 'bg-red-600 hover:bg-red-500 border-white text-amber-300 shadow-[0_0_18px_rgba(220,38,38,0.65)] cursor-pointer'
                  : viewer.hand.length === 1 && viewer.calledUno
                    ? 'bg-emerald-700/80 border-emerald-400 text-white cursor-default'
                    : 'bg-slate-800/70 border-slate-700 text-slate-500 cursor-not-allowed'
              }`}
            >
              {viewer.hand.length === 1 && viewer.calledUno ? '¡UNO ✓!' : '¡UNO!'}
            </button>
          </div>
        </div>

        {/* Fanned Player Hand */}
        {!isPassHidden && (
          <div
            className="w-full max-w-6xl overflow-x-auto cyber-scroll flex items-end justify-center pt-5 pb-3 px-6 sm:pt-8 sm:pb-5 sm:px-8 min-h-[144px] sm:min-h-[200px] lg:min-h-[214px]"
            role="group"
            aria-label="Tu mano de cartas"
          >
            <div className="flex items-end justify-center">
              {viewer.hand.map((card, idx) => {
                const center = (handCount - 1) / 2;
                const offset = idx - center;
                const norm = handCount > 1 ? offset / center : 0;
                const rotateDeg = norm * maxTiltDeg * 0.48;
                const arcY = Math.abs(norm) * Math.abs(norm) * 8;
                const playable = isViewerTurn && isCardPlayable(card, gameState);
                const dimmed = isViewerTurn && !playable;
                const isDrawnHighlight = card.id === gameState.drawnCardId;

                return (
                  <div
                    key={card.id}
                    className={`relative shrink-0 transition-transform duration-150 ease-out ${
                      playable
                        ? 'hover:-translate-y-5 hover:scale-[1.06] hover:z-40'
                        : 'hover:-translate-y-1.5 hover:z-30'
                    } ${isDrawnHighlight ? 'animate-card-draw' : ''}`}
                    style={{
                      marginLeft: idx === 0 ? 0 : `${fanOverlapPx}px`,
                      transform: `translateY(${playable ? arcY - 10 : arcY}px) rotate(${rotateDeg}deg)`,
                      zIndex: isDrawnHighlight ? 35 : idx + 1,
                    }}
                  >
                    <UnoCard
                      card={card}
                      size="md"
                      playable={playable}
                      dimmed={dimmed}
                      highlighted={isDrawnHighlight}
                      disabled={!playable}
                      colorblindMode={colorblindMode}
                      onClick={() => handlePlayCard(card)}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ========== MODAL OVERLAYS ========== */}
      {gameState.phase === 'awaiting_wild_color' &&
        gameState.players[
          gameState.openingWildPick
            ? gameState.currentPlayerIndex
            : (gameState.lastPlayedByIndex ?? gameState.currentPlayerIndex)
        ]?.kind === 'human' && (
          <RadialColorPicker
            onSelect={handlePickWildColor}
            colorblindMode={colorblindMode}
            title={
              gameState.openingWildPick
                ? 'NAT inicial: elige el color de partida'
                : 'Elige el nuevo color / protocolo'
            }
          />
        )}

      {gameState.phase === 'awaiting_challenge' &&
        !activeQuiz &&
        gameState.pendingChallenge &&
        gameState.players[gameState.currentPlayerIndex].kind === 'human' && (
          <ChallengeModal
            challenge={gameState.pendingChallenge}
            attackerName={gameState.players[gameState.pendingChallenge.attackerIndex].name}
            defenderName={gameState.players[gameState.pendingChallenge.defenderIndex].name}
            canStack={canStackFromChallenge}
            quizEnabled={Boolean(gameState.config.quizDefense)}
            colorblindMode={colorblindMode}
            onAccept={() => handleChallengeDecision('accept')}
            onChallenge={() => handleChallengeDecision('challenge')}
            onStack={handleStackWild4FromChallenge}
            onStartQuiz={openDefenseQuiz}
          />
        )}

      {activeQuiz && (
        <QuizDefenseModal
          question={activeQuiz}
          pendingDraw={gameState.pendingDrawCount > 0 ? gameState.pendingDrawCount : 4}
          onFinish={handleQuizFinish}
        />
      )}

      {gameState.lastAuditReport && !activeQuiz && (
        <AuditResultModal
          report={gameState.lastAuditReport}
          colorblindMode={colorblindMode}
          onClose={() => setGameState((prev) => (prev ? clearAuditReport(prev) : prev))}
        />
      )}

      {gameState.phase === 'awaiting_swap_target' &&
        gameState.pendingSwapPlayerIndex !== null && (
          <SwapTargetModal
            state={gameState}
            actorIndex={gameState.pendingSwapPlayerIndex}
            onSelectTarget={handleChooseSwap}
          />
        )}

      {gameState.phase === 'pass_device' && gameState.nextHumanIndex !== null && (
        <PassDeviceModal
          playerName={gameState.players[gameState.nextHumanIndex].name}
          onReveal={() => {
            sound.playSelect();
            setGameState(confirmPassDevice(gameState));
          }}
        />
      )}

      {paused && (
        <PauseModal
          onResume={() => setPaused(false)}
          onRestart={() => startMatch(gameState.config)}
          onOpenRules={() => setShowRules(true)}
          onExitToTitle={handleExitToTitle}
        />
      )}

      {(gameState.phase === 'round_over' || gameState.phase === 'game_over') &&
        gameState.roundSummary &&
        !gameState.lastAuditReport && (
          <SummaryModal
            summary={gameState.roundSummary}
            mode={gameState.config.mode}
            targetScore={gameState.config.targetScore}
            isGameOver={gameState.phase === 'game_over'}
            onNextRound={handleNextRound}
            onNewGame={() => startMatch(gameState.config)}
            onExitToTitle={handleExitToTitle}
          />
        )}

      {showRules && (
        <RulesModal
          onClose={() => setShowRules(false)}
          colorblindMode={colorblindMode}
        />
      )}
    </div>
  );
}
