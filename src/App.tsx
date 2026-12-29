import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, House, Layers, Lightbulb, Pause, Play, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { btnPrimary } from './components/Dialog';
import { AttackDialog, FamilyDialog, HelpDialog, QuizDialog, RoundDialog, TargetDialog } from './components/Dialogs';
import { CardFace } from './components/GameCard';
import { FamilyIcon, TeamBadge } from './components/icons';
import { DEFAULT_SETUP, Setup, TitleScreen } from './components/TitleScreen';
import { cpuAction, planTurn } from './game/ai';
import { ATTACKS, DEFENSES, FAMILIES, FAMILY_IDS, MARKS, SERVICES } from './game/data';
import { apply, cardName, createGame, DECK, info, migrates, top, whyNot } from './game/engine';
import { pickQuestion } from './game/quiz';
import type { Question } from './game/quiz';
import { soundEngine } from './game/sound';
import { loadGame, loadMuted, saveGame, saveMuted } from './game/storage';
import type { Action, AttackId, DefenseId, GameState } from './game/types';

type Modal = { kind: 'help' } | { kind: 'target'; card: string; id: AttackId } | { kind: 'family'; card: string; id: DefenseId } | { kind: 'quiz'; q: Question & { shown: string[] } };

const CPU_DELAY_MS = 1200;

function playSound(next: GameState, a: Action): void {
  if (next.phase === 'over' || next.phase === 'round') return soundEngine.playVictory();
  if (next.phase === 'respond') return soundEngine.playAttack();
  if (a.type === 'defend' || next.bonus) return soundEngine.playSecure();
  if (a.type === 'quiz' && a.ok) return soundEngine.playCorrect();
  if (a.type === 'play') return soundEngine.playCard();
  if (a.type !== 'pass') return soundEngine.playDraw();
}

/** Orden fijo de la mano: servicios por familia, luego ataques y defensas */
const ORDER = new Map(DECK.map((c, i) => [c, i]));
const sorted = (hand: string[]) => [...hand].sort((a, b) => ORDER.get(a)! - ORDER.get(b)!);

/** Quién tiene que decidir ahora: el turno o, si hay un ataque, quien lo recibe */
const deciding = (s: GameState): number | null => (s.phase === 'round' || s.phase === 'over' ? null : s.phase === 'respond' ? s.attack!.to : s.turn);

const savedText = (s: GameState | null) => s && `Partida guardada: ronda ${s.round}, ${s.players.map((p) => `${p.name} ${p.risk}`).join(', ')}.`;

function explain(card: string): string {
  const c = info(card);
  if (c.kind === 'attack') return ATTACKS[c.id].text;
  if (c.kind === 'defense') return DEFENSES[c.id].text;
  return c.service.by ? `${c.service.text} Sustituto: ${SERVICES[c.service.by].name}.` : c.service.text;
}

function adviceFor(s: GameState): { card: string | null; text: string } {
  const a = planTurn(s, Math.random, 'experta');
  if (a.type !== 'play') return { card: null, text: a.type === 'draw' ? 'Consejo: roba una carta.' : 'Consejo: no juegues nada y termina el turno.' };
  const c = info(a.card);
  const why = migrates(a.card, top(s)) ? ' Es una migración y jugarás otra vez.' : c.kind === 'attack' ? ` Contra ${s.players[a.to!].name}.` : c.kind === 'defense' ? ` Pasa a ${FAMILIES[a.family!].name}.` : '';
  return { card: a.card, text: `Consejo: ${cardName(a.card)}.${why}` };
}

export default function App() {
  const [game, setGame] = useState<GameState | null>(null);
  const [saved, setSaved] = useState<GameState | null>(loadGame);
  const [setup, setSetup] = useState<Setup>(DEFAULT_SETUP);
  const [modal, setModal] = useState<Modal | null>(null);
  /** De quién son las cartas que hay en pantalla. Con varias personas, cada una descubre las suyas */
  const [viewer, setViewer] = useState<number | null>(null);
  const [advice, setAdvice] = useState<{ card: string | null; text: string } | null>(null);
  const [closed, setClosed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(() => {
    const m = loadMuted();
    soundEngine.setMuted(m);
    return m;
  });
  const gameRef = useRef<GameState | null>(null);

  /** Único punto por el que avanza la partida: comprueba la jugada, guarda y suena */
  const act = useCallback((a: Action) => {
    const next = gameRef.current && apply(gameRef.current, a);
    if (!next) return;
    gameRef.current = next;
    setGame(next);
    saveGame(next);
    playSound(next, a);
    setModal(null);
    setAdvice(null);
  }, []);

  const open = (s: GameState) => {
    gameRef.current = s;
    setGame(s);
    saveGame(s);
    const people = s.players.flatMap((p, i) => (p.cpu ? [] : [i]));
    setViewer(people.length === 1 ? people[0] : null);
    setModal(null);
    setAdvice(null);
    setClosed(false);
    setPaused(false);
    window.scrollTo(0, 0);
  };

  const goHome = () => {
    setSaved(loadGame());
    gameRef.current = null;
    setGame(null);
    setModal(null);
    window.scrollTo(0, 0);
  };

  // La CPU espera mientras haya una ventana abierta
  useEffect(() => {
    if (!game || modal || paused) return;
    const a = cpuAction(game);
    if (!a) return;
    const id = window.setTimeout(() => act(a), game.fast ? CPU_DELAY_MS / 2 : CPU_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [game, modal, paused, act]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // La pregunta no se puede cerrar sin responder
      if (e.key === 'Escape') setModal((m) => (m?.kind === 'quiz' ? m : null));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!game) {
    const { count, players, ...cfg } = setup;
    return <TitleScreen setup={setup} saved={savedText(saved)} onChange={setSetup} onStart={() => open(createGame({ ...cfg, players: players.slice(0, count) }))} onContinue={() => saved && open(saved)} />;
  }

  const now = deciding(game);
  const person = now !== null && !game.players[now].cpu;
  const curtain = person && viewer !== now;
  const mine = person && !curtain && game.phase !== 'respond';
  const shown = curtain || viewer === null ? null : game.players[viewer];
  const topCard = top(game);
  const topInfo = info(topCard);
  const me = game.players[game.turn];
  const attacked = person && !curtain && game.phase === 'respond' && !modal;
  const finished = game.phase === 'round' || (game.phase === 'over' && !closed);
  const dialogOpen = modal !== null || attacked || (finished && !modal);

  const pick = (card: string) => {
    if (!mine) return;
    const why = whyNot(game, card);
    if (why) return setAdvice({ card: null, text: `${cardName(card)}: ${why}` });
    const c = info(card);
    const last = me.hand.length === 1;
    const rivals = game.players.map((_, i) => i).filter((i) => i !== game.turn);
    if (c.kind === 'attack' && rivals.length > 1 && !last) return setModal({ kind: 'target', card, id: c.id });
    if (c.kind === 'defense' && !last) return setModal({ kind: 'family', card, id: c.id });
    act({ type: 'play', card, to: rivals[0], family: FAMILY_IDS[0] });
  };

  const headline =
    now === null
      ? game.phase === 'over'
        ? 'Partida terminada'
        : `Fin de la ronda ${game.round}`
      : game.phase === 'respond'
        ? `${game.players[now].name} recibe ${ATTACKS[game.attack!.id].name}`
        : !person
          ? `Turno de ${me.name} (CPU)`
          : game.bonus
            ? `${me.name}: has migrado, juega otra vez`
            : game.phase === 'drawn'
              ? `${me.name}: juega la carta robada o guárdala`
              : `Turno de ${me.name}`;

  const iconBtn = 'h-10 px-2.5 sm:px-3 inline-flex items-center gap-2 rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-sm';

  return (
    <>
      <div className="min-h-screen lg:h-screen flex flex-col" inert={dialogOpen}>
        <header className="border-b border-slate-800 bg-[#0a1322] px-3 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
            <img src="./logo.png" alt="" className="w-8 h-8 sm:w-10 sm:h-10" />
            <h1 className="font-display text-2xl font-bold hidden sm:block">GhostCortafuegos</h1>
            <span className="text-sm text-slate-300 whitespace-nowrap">
              Ronda {game.round}
              {game.target > 1 && ` · Hasta ${game.target}`}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button type="button" className={iconBtn} aria-label="Ayuda" onClick={() => setModal({ kind: 'help' })}>
              <BookOpen className="w-4 h-4" /> <span className="hidden md:inline">Ayuda</span>
            </button>
            <button
              type="button"
              className={iconBtn}
              aria-label={muted ? 'Activar sonido' : 'Silenciar'}
              onClick={() => {
                soundEngine.setMuted(!muted);
                saveMuted(!muted);
                setMuted(!muted);
              }}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button type="button" className={iconBtn} aria-label="Inicio" title="La partida queda guardada" onClick={goHome}>
              <House className="w-4 h-4" /> <span className="hidden md:inline">Inicio</span>
            </button>
          </div>
        </header>

        <ul aria-label="Equipos" className={`border-b border-slate-800 bg-[#0a1322] p-2 grid gap-2 grid-cols-2 ${['', '', '', 'sm:grid-cols-3', 'sm:grid-cols-4'][game.players.length]}`}>
          {game.players.map((p, i) => (
            <li key={i} data-testid="team" className={`rounded-lg border px-2.5 py-1.5 min-w-0 ${i === now ? 'border-white bg-slate-800' : 'border-slate-700'}`}>
              <div className="flex items-center gap-2">
                <TeamBadge p={i} />
                <strong className="text-sm truncate flex-1">{p.name}</strong>
                {p.down && (
                  <span className="text-xs text-rose-300" title="Pierde el próximo turno">
                    DDoS
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-200 whitespace-nowrap">
                <span className={p.hand.length <= 2 ? 'text-amber-300 font-bold' : ''}>
                  {p.hand.length} {p.hand.length === 1 ? 'carta' : 'cartas'}
                </span>
                {game.target > 1 && ` · Riesgo ${p.risk}`}
              </p>
            </li>
          ))}
        </ul>

        <main className="flex-1 flex flex-col lg:min-h-0 lg:grid lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex flex-col flex-1 lg:min-h-0">
            <section aria-label="Mesa" className="flex-1 flex items-center justify-center gap-4 sm:gap-7 px-3 py-4 bg-[#0b1626]">
              <CardFace card={topCard} big />
              <div className="min-w-0 max-w-sm space-y-2">
                <p role="status" className="font-display text-xl sm:text-2xl font-bold leading-tight">
                  {headline}
                </p>
                {now !== null && game.phase !== 'respond' && (
                  <p className="text-sm">
                    Vale{' '}
                    <strong className="inline-flex items-center gap-1 align-bottom">
                      <FamilyIcon family={game.family} size={15} /> {FAMILIES[game.family].name}
                    </strong>
                    {topInfo.kind === 'service' && (
                      <>
                        {' '}
                        o <strong>{MARKS[topInfo.service.mark].name.toLowerCase()}</strong>
                      </>
                    )}
                    .
                  </p>
                )}
                <p className="text-sm text-slate-300">{explain(topCard)}</p>
              </div>
            </section>

            <section aria-label="Tu mano" className="border-t border-slate-800 bg-[#0a1322] px-3 py-3">
              <div className="flex flex-wrap items-center gap-2 min-h-10">
                {mine && (
                  <>
                    {game.phase === 'play' && !game.bonus ? (
                      <button type="button" className={iconBtn} onClick={() => act({ type: 'draw' })}>
                        <Layers className="w-4 h-4" /> Robar
                      </button>
                    ) : (
                      <button type="button" className={iconBtn} onClick={() => act({ type: 'pass' })}>
                        <SkipForward className="w-4 h-4" /> {game.bonus ? 'Terminar turno' : 'Guardarla y pasar'}
                      </button>
                    )}
                    <button type="button" className={iconBtn} onClick={() => setAdvice(adviceFor(game))}>
                      <Lightbulb className="w-4 h-4" /> Consejo
                    </button>
                  </>
                )}
                {!person && now !== null && (
                  <button type="button" className={iconBtn} onClick={() => setPaused((v) => !v)}>
                    {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />} {paused ? 'Seguir' : 'Pausar'}
                  </button>
                )}
                {game.phase === 'over' && (
                  <button type="button" className={btnPrimary} onClick={() => setClosed(false)}>
                    Ver resultado
                  </button>
                )}
                <p aria-live="polite" className="text-sm text-slate-200 basis-full sm:basis-auto sm:flex-1">
                  {advice?.text ?? game.log[0]?.text}
                </p>
              </div>
              {curtain ? (
                <div className="py-6 text-center space-y-3">
                  <p>Pasa el dispositivo a {game.players[now!].name}.</p>
                  <button type="button" className={btnPrimary} onClick={() => setViewer(now)}>
                    Soy {game.players[now!].name}, ver mis cartas
                  </button>
                </div>
              ) : shown ? (
                <ul aria-label={`Cartas de ${shown.name}`} className="mt-2 flex flex-wrap justify-center gap-2 lg:max-h-[296px] overflow-y-auto thin-scroll p-1">
                  {sorted(shown.hand).map((c) => {
                    const ok = mine && !whyNot(game, c);
                    return (
                      <li key={c}>
                        <button
                          type="button"
                          data-card={c}
                          aria-disabled={!ok}
                          aria-label={`${cardName(c)}${ok ? '' : ', no se puede jugar'}`}
                          onClick={() => pick(c)}
                          className={`block rounded-md ${c === advice?.card || c === game.drawn ? 'ring-3 ring-white' : ''} ${ok ? 'hover:brightness-125' : 'opacity-45'}`}
                        >
                          <CardFace card={c} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="py-6 text-center text-slate-300">Las cartas se descubren al llegar el turno de cada persona.</p>
              )}
            </section>
          </div>

          <aside aria-label="Jugadas" className="border-t lg:border-t-0 lg:border-l border-slate-800 p-3 lg:overflow-y-auto thin-scroll">
            <h2 className="font-semibold text-sm mb-2">Últimas jugadas</h2>
            <ol className="space-y-1.5 text-sm">
              {game.log.slice(0, 18).map((l) => (
                <li key={l.id} className="flex gap-2 text-slate-200">
                  <span className="w-[18px] shrink-0 pt-0.5">{l.p !== null && <TeamBadge p={l.p} size={14} />}</span>
                  {l.text}
                </li>
              ))}
            </ol>
          </aside>
        </main>
      </div>

      {modal?.kind === 'help' && <HelpDialog onClose={() => setModal(null)} />}
      {modal?.kind === 'target' && <TargetDialog game={game} attack={modal.id} onPick={(to) => act({ type: 'play', card: modal.card, to })} onClose={() => setModal(null)} />}
      {modal?.kind === 'family' && <FamilyDialog defense={modal.id} onPick={(family) => act({ type: 'play', card: modal.card, family })} onClose={() => setModal(null)} />}
      {modal?.kind === 'quiz' && <QuizDialog q={modal.q} onDone={act} />}
      {attacked && (
        <AttackDialog
          game={game}
          canAsk={game.quiz && pickQuestion(game, game.attack!.id) !== null}
          onAct={act}
          onAsk={() => {
            const q = pickQuestion(game, game.attack!.id);
            if (q) setModal({ kind: 'quiz', q });
          }}
        />
      )}
      {finished && !modal && <RoundDialog game={game} onNext={() => act({ type: 'next' })} onHome={goHome} onClose={game.phase === 'over' ? () => setClosed(true) : undefined} />}
    </>
  );
}
