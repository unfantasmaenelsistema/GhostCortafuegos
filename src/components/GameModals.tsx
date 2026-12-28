import React, { useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Eye,
  GraduationCap,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import {
  COLORBLIND_SYMBOLS,
  ENCYCLOPEDIA_ENTRIES,
  QuizQuestion,
  calculateMitigatedDraw,
} from '../game/education';
import {
  AuditReport,
  GameState,
  PROTOCOL_META,
  PendingChallenge,
  RoundSummary,
} from '../game/types';
import { UnoCard } from './UnoCard';

/* ================= DDOS +4 Challenge Modal ================= */
interface ChallengeModalProps {
  challenge: PendingChallenge;
  attackerName: string;
  defenderName: string;
  canStack: boolean;
  quizEnabled: boolean;
  colorblindMode: boolean;
  onAccept: () => void;
  onChallenge: () => void;
  onStack: () => void;
  onStartQuiz: () => void;
}

export const ChallengeModal: React.FC<ChallengeModalProps> = ({
  challenge,
  attackerName,
  defenderName,
  canStack,
  quizEnabled,
  colorblindMode,
  onAccept,
  onChallenge,
  onStack,
  onStartQuiz,
}) => {
  const prevMeta = PROTOCOL_META[challenge.previousColor];
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040811]/84 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Desafío al DDOS +4"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#0f172a] border border-red-500/60 shadow-[0_24px_60px_rgba(0,0,0,0.8)] p-6 text-center">
        <div className="mx-auto w-12 h-12 rounded-full bg-red-600/20 border border-red-500/60 flex items-center justify-center text-red-400 mb-3">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="font-display text-3xl font-bold text-slate-100 tracking-wide">
          Ataque DDOS +4
        </h2>
        <p className="mt-2 text-sm text-slate-300 leading-relaxed">
          <strong className="text-white">{attackerName}</strong> lanzó un{' '}
          <strong className="text-amber-300">DDOS +4</strong> contra{' '}
          <strong className="text-white">{defenderName}</strong>. El color previo era{' '}
          <span className="font-semibold" style={{ color: prevMeta.lightHex }}>
            {colorblindMode ? `${COLORBLIND_SYMBOLS[challenge.previousColor]} ` : ''}
            {prevMeta.label} ({prevMeta.protocol})
          </span>
          .
        </p>
        <p className="mt-2 text-xs text-slate-400 leading-relaxed">
          Si auditas y {attackerName} tenía alguna carta{' '}
          <span className="font-semibold text-slate-200">{prevMeta.label}</span>, él roba 4.
          Si jugó legal, tú robas 6 y pierdes el turno.
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          {canStack && (
            <button
              type="button"
              onClick={onStack}
              className="w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-sm transition-colors cursor-pointer"
            >
              Encadenar mi DDOS +4 (+8 al siguiente)
            </button>
          )}
          <button
            type="button"
            onClick={onChallenge}
            className="w-full py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm transition-colors cursor-pointer"
          >
            Auditar (+4 / Desafiar)
          </button>
          {quizEnabled && (
            <button
              type="button"
              onClick={onStartQuiz}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm transition-colors cursor-pointer"
            >
              <GraduationCap className="w-4 h-4" />
              Mitigar con pregunta (+4 → +2)
            </button>
          )}
          <button
            type="button"
            onClick={onAccept}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-semibold text-sm transition-colors cursor-pointer"
          >
            Aceptar y robar 4 cartas
          </button>
        </div>
      </div>
    </div>
  );
};

/* ================= Cybersecurity Quiz Defense Modal ================= */
interface QuizDefenseModalProps {
  question: QuizQuestion;
  pendingDraw: number;
  onFinish: (correct: boolean) => void;
}

export const QuizDefenseModal: React.FC<QuizDefenseModalProps> = ({
  question,
  pendingDraw,
  onFinish,
}) => {
  const [selected, setSelected] = useState<number | null>(null);
  const mitigated = calculateMitigatedDraw(pendingDraw);
  const answered = selected !== null;
  const isCorrect = selected === question.correctIndex;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040811]/86 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Pregunta defensiva de ciberseguridad"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#0f172a] border border-blue-500/60 shadow-2xl p-6">
        <div className="flex items-center gap-2.5 text-blue-300 mb-2">
          <GraduationCap className="w-5 h-5" />
          <span className="font-mono text-xs font-bold tracking-wider">
            DEFENSA ACTIVA · +{pendingDraw} → +{mitigated} si aciertas
          </span>
        </div>

        <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-100 leading-tight">
          {question.question}
        </h2>

        <div className="mt-4 space-y-2.5">
          {question.options.map((opt, idx) => {
            let style =
              'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800 hover:border-blue-400';
            if (answered) {
              if (idx === question.correctIndex) {
                style = 'bg-emerald-900/50 border-emerald-400 text-emerald-100';
              } else if (idx === selected) {
                style = 'bg-red-900/50 border-red-400 text-red-100';
              } else {
                style = 'bg-slate-900/60 border-slate-800 text-slate-500';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={answered}
                onClick={() => setSelected(idx)}
                className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-medium transition-colors ${
                  answered ? 'cursor-default' : 'cursor-pointer'
                } ${style}`}
              >
                <span className="font-mono text-xs opacity-70 mr-2">{idx + 1}.</span>
                {opt}
              </button>
            );
          })}
        </div>

        {answered && (
          <div className="mt-4 rounded-xl border border-slate-700 bg-slate-900/90 p-3.5 text-sm">
            <div className="flex items-center gap-2 font-bold mb-1">
              {isCorrect ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="text-emerald-300">
                    {mitigated === 0
                      ? '¡Ataque bloqueado por completo (+0 cartas)!'
                      : `¡Mitigación aplicada! Solo robas ${mitigated} cartas.`}
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 text-red-400" />
                  <span className="text-red-300">
                    Incorrecto: recibes +{pendingDraw} cartas.
                  </span>
                </>
              )}
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{question.explanation}</p>
            <button
              type="button"
              onClick={() => onFinish(isCorrect)}
              className="mt-3 w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm cursor-pointer"
            >
              Continuar
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* ================= DDOS +4 Audit Explanation Modal ================= */
interface AuditResultModalProps {
  report: AuditReport;
  colorblindMode: boolean;
  onClose: () => void;
}

export const AuditResultModal: React.FC<AuditResultModalProps> = ({
  report,
  colorblindMode,
  onClose,
}) => {
  const prevMeta = PROTOCOL_META[report.previousColor];
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040811]/84 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Informe de auditoría DDOS +4"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#0f172a] border border-slate-600 shadow-2xl p-6 text-center">
        <div
          className={`mx-auto w-12 h-12 rounded-full flex items-center justify-center mb-3 border ${
            report.wasBluff
              ? 'bg-emerald-600/20 border-emerald-400 text-emerald-300'
              : 'bg-red-600/20 border-red-400 text-red-300'
          }`}
        >
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h2 className="font-display text-3xl font-bold text-slate-100">
          {report.wasBluff ? '¡Auditoría exitosa!' : 'Auditoría fallida'}
        </h2>
        <p className="mt-2 text-sm text-slate-300 leading-relaxed">
          {report.wasBluff ? (
            <>
              <strong className="text-white">{report.attackerName}</strong> sí tenía cartas de{' '}
              <span className="font-semibold" style={{ color: prevMeta.lightHex }}>
                {colorblindMode ? `${COLORBLIND_SYMBOLS[report.previousColor]} ` : ''}
                {prevMeta.label} ({prevMeta.protocol})
              </span>{' '}
              en la mano antes de lanzar el DDOS +4.
            </>
          ) : (
            <>
              <strong className="text-white">{report.attackerName}</strong> no tenía ninguna carta{' '}
              <span className="font-semibold" style={{ color: prevMeta.lightHex }}>
                {colorblindMode ? `${COLORBLIND_SYMBOLS[report.previousColor]} ` : ''}
                {prevMeta.label} ({prevMeta.protocol})
              </span>
              . La jugada fue legal.
            </>
          )}
        </p>

        {report.wasBluff && report.evidenceCard && (
          <div className="mt-4 flex flex-col items-center gap-1.5">
            <span className="text-[11px] font-mono text-slate-400">
              Evidencia detectada en mano de {report.attackerName}:
            </span>
            <UnoCard card={report.evidenceCard} size="sm" colorblindMode={colorblindMode} />
          </div>
        )}

        <p className="mt-4 font-mono text-xs text-amber-300">
          Penalización: {report.penalizedName} roba {report.penaltyCards} cartas.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-bold text-sm cursor-pointer"
        >
          Continuar
        </button>
      </div>
    </div>
  );
};

/* ================= Rule 7 Swap Target Picker ================= */
interface SwapModalProps {
  state: GameState;
  actorIndex: number;
  onSelectTarget: (targetIndex: number) => void;
}

export const SwapTargetModal: React.FC<SwapModalProps> = ({
  state,
  actorIndex,
  onSelectTarget,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040811]/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Intercambiar mano"
    >
      <div className="w-full max-w-sm rounded-2xl bg-[#0f172a] border border-slate-700 shadow-2xl p-6 text-center">
        <ArrowLeftRight className="w-7 h-7 text-amber-300 mx-auto mb-2" />
        <h2 className="font-display text-3xl font-bold text-slate-100">
          Regla 7 · Intercambiar
        </h2>
        <p className="mt-1.5 text-sm text-slate-400">
          Elige con qué rival intercambiar todas tus cartas.
        </p>

        <div className="mt-4 space-y-2">
          {state.players.map((p, idx) => {
            if (idx === actorIndex) return null;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectTarget(idx)}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-sm transition-colors cursor-pointer"
              >
                <span>{p.name}</span>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {p.hand.length} carta{p.hand.length === 1 ? '' : 's'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ================= Pass & Play Privacy Curtain ================= */
interface PassDeviceModalProps {
  playerName: string;
  onReveal: () => void;
}

export const PassDeviceModal: React.FC<PassDeviceModalProps> = ({
  playerName,
  onReveal,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060a14] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Turno de ${playerName}`}
    >
      <div className="w-full max-w-sm rounded-2xl bg-[#0f172a] border border-slate-700 p-7 text-center shadow-2xl">
        <Eye className="w-8 h-8 text-blue-400 mx-auto mb-3" />
        <h2 className="font-display text-3xl font-bold text-slate-100 tracking-wide">
          Turno de {playerName}
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Pasa el dispositivo para mantener ocultas las cartas rivales.
        </p>
        <button
          type="button"
          onClick={onReveal}
          className="mt-6 w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm transition-colors cursor-pointer"
        >
          Ver mis cartas
        </button>
      </div>
    </div>
  );
};

/* ================= Pause Modal ================= */
interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onOpenRules: () => void;
  onExitToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestart,
  onOpenRules,
  onExitToTitle,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040811]/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Juego en pausa"
    >
      <div className="w-full max-w-xs rounded-2xl bg-[#0f172a] border border-slate-700 p-6 text-center shadow-2xl">
        <Pause className="w-7 h-7 text-slate-200 mx-auto mb-2" />
        <h2 className="font-display text-3xl font-bold text-slate-100">Pausa</h2>
        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Reanudar
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-sm transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Nueva ronda
          </button>
          <button
            type="button"
            onClick={onOpenRules}
            className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-medium text-sm transition-colors cursor-pointer"
          >
            Reglas y enciclopedia
          </button>
          <button
            type="button"
            onClick={onExitToTitle}
            className="w-full py-2 rounded-xl text-slate-400 hover:text-white text-sm transition-colors cursor-pointer"
          >
            Menú principal
          </button>
        </div>
      </div>
    </div>
  );
};

/* ================= Round Over / Tournament Victory Modal with Educational Stats ================= */
interface SummaryModalProps {
  summary: RoundSummary;
  mode: 'single' | 'tournament';
  targetScore: number;
  isGameOver: boolean;
  onNextRound: () => void;
  onNewGame: () => void;
  onExitToTitle: () => void;
}

export const SummaryModal: React.FC<SummaryModalProps> = ({
  summary,
  mode,
  targetScore,
  isGameOver,
  onNextRound,
  onNewGame,
  onExitToTitle,
}) => {
  const sorted = [...summary.breakdown].sort((a, b) => b.totalScore - a.totalScore);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040811]/86 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Resumen de ronda"
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto cyber-scroll rounded-2xl bg-[#0f172a] border border-amber-400/50 shadow-[0_24px_64px_rgba(0,0,0,0.85)] p-6">
        <div className="text-center">
          <div className="mx-auto w-12 h-12 rounded-full bg-amber-400/15 border border-amber-400/50 flex items-center justify-center text-amber-300 mb-3">
            <Trophy className="w-6 h-6" />
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-100 tracking-wide">
            {summary.isTournamentWinner
              ? `¡${summary.winnerName} gana el torneo!`
              : `¡${summary.winnerName} gana la ronda ${summary.roundNumber}!`}
          </h2>
          <p className="mt-1 text-sm text-amber-300 font-mono tabular-nums">
            +{summary.pointsEarned} puntos obtenidos
            {mode === 'tournament' ? ` · Meta: ${targetScore} pts` : ''}
          </p>
        </div>

        {/* Score breakdown table */}
        <div className="mt-5 rounded-xl border border-slate-800 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-900/90 text-xs text-slate-400">
              <tr>
                <th className="text-left py-2.5 px-3 font-semibold">Jugador</th>
                <th className="text-right py-2.5 px-2.5 font-semibold">Cartas</th>
                <th className="text-right py-2.5 px-2.5 font-semibold">Valor</th>
                {mode === 'tournament' && (
                  <th className="text-right py-2.5 px-2.5 font-semibold">Total</th>
                )}
                <th className="text-right py-2.5 px-2.5 font-semibold">Bloq.</th>
                <th className="text-right py-2.5 px-2.5 font-semibold">Auditorías</th>
                <th className="text-right py-2.5 px-3 font-semibold">Defendidas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 font-mono tabular-nums text-xs sm:text-sm">
              {sorted.map((row) => {
                const isWinner = row.playerId === summary.winnerId;
                return (
                  <tr
                    key={row.playerId}
                    className={isWinner ? 'bg-amber-400/10 text-amber-200' : 'text-slate-300'}
                  >
                    <td className="py-2.5 px-3 font-sans font-semibold text-slate-100 whitespace-nowrap">
                      {row.playerName}
                      {isWinner && (
                        <span className="ml-2 text-[10px] font-mono text-amber-300">
                          GANADOR
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-2.5 text-right">{row.cardsLeft}</td>
                    <td className="py-2.5 px-2.5 text-right">
                      {isWinner ? `+${summary.pointsEarned}` : `${row.cardPoints}`}
                    </td>
                    {mode === 'tournament' && (
                      <td className="py-2.5 px-2.5 text-right font-bold text-slate-100">
                        {row.totalScore}
                      </td>
                    )}
                    <td className="py-2.5 px-2.5 text-right text-emerald-300">
                      {row.stats.attacksBlocked}
                    </td>
                    <td className="py-2.5 px-2.5 text-right text-blue-300">
                      {row.stats.auditsCorrect}/{row.stats.auditsTotal}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-200">
                      {row.stats.cardsDefended}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          {!isGameOver ? (
            <button
              type="button"
              onClick={onNextRound}
              className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-sm transition-colors cursor-pointer"
            >
              Siguiente ronda
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onNewGame}
              className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm transition-colors cursor-pointer"
            >
              Jugar de nuevo
            </button>
          )}
          <button
            type="button"
            onClick={onExitToTitle}
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-sm transition-colors cursor-pointer"
          >
            Menú principal
          </button>
        </div>
      </div>
    </div>
  );
};

/* ================= Rules & Interactive Cybersecurity Encyclopedia Modal ================= */
interface RulesModalProps {
  onClose: () => void;
  colorblindMode?: boolean;
}

export const RulesModal: React.FC<RulesModalProps> = ({
  onClose,
  colorblindMode = false,
}) => {
  const [tab, setTab] = useState<'rules' | 'glossary'>('rules');
  const [selectedId, setSelectedId] = useState<string>(ENCYCLOPEDIA_ENTRIES[0].id);
  const selectedEntry =
    ENCYCLOPEDIA_ENTRIES.find((e) => e.id === selectedId) ?? ENCYCLOPEDIA_ENTRIES[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040811]/84 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Reglas y enciclopedia de FIREWALL UNO"
    >
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto cyber-scroll rounded-2xl bg-[#0f172a] border border-slate-700 shadow-2xl p-6">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <h2 className="font-display text-3xl font-bold text-slate-100 leading-none">
              FIREWALL UNO
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Baraja oficial de 108 cartas y conceptos reales de ciberseguridad
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar reglas"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented tabs */}
        <div className="mt-4 inline-flex items-center gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800">
          <button
            type="button"
            onClick={() => setTab('rules')}
            className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              tab === 'rules'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Reglas oficiales
          </button>
          <button
            type="button"
            onClick={() => setTab('glossary')}
            className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              tab === 'glossary'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Enciclopedia de cartas
          </button>
        </div>

        {tab === 'rules' ? (
          <div className="mt-4 space-y-4 text-sm text-slate-300 leading-relaxed">
            <div>
              <h3 className="font-bold text-slate-100 mb-1">Colores / Protocolos</h3>
              <p className="text-xs text-slate-400">
                <strong className="text-red-400">▲ Rojo (Firewall / HTTP)</strong> ·{' '}
                <strong className="text-blue-400">■ Azul (TCP / Blue Team)</strong> ·{' '}
                <strong className="text-emerald-400">◆ Verde (SSH / Cifrado)</strong> ·{' '}
                <strong className="text-amber-300">● Amarillo (DNS / Routing)</strong>
              </p>
            </div>

            <div>
              <h3 className="font-bold text-slate-100 mb-1">Cartas especiales</h3>
              <ul className="space-y-1 text-xs text-slate-300 list-disc list-inside">
                <li>
                  <strong>DROP (20 pts):</strong> salta el turno del siguiente jugador.
                </li>
                <li>
                  <strong>REVERSE PROXY (20 pts):</strong> invierte el sentido de giro. En 2
                  jugadores actúa exactamente como un DROP.
                </li>
                <li>
                  <strong>SYN FLOOD +2 (20 pts):</strong> el siguiente roba 2 y pierde turno (o
                  encadena otro +2 si Acumulación está activa).
                </li>
                <li>
                  <strong>NAT SWITCH (50 pts):</strong> comodín que cambia el color activo.
                </li>
                <li>
                  <strong>DDOS +4 (50 pts):</strong> cambia el color y obliga a robar 4. El
                  afectado puede <strong>Auditar</strong>: si el lanzador tenía cartas del color
                  anterior, roba 4 el lanzador; si era legal, roba 6 el desafiante.
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold text-slate-100 mb-1">Defensa activa y ¡UNO!</h3>
              <p className="text-xs text-slate-300">
                Con <strong>Trivia defensiva</strong> activa, cuando te atacan con +2 o +4
                puedes responder una pregunta real de ciberseguridad para bloquear el ataque
                (+2 → 0) o reducirlo a la mitad (+4 → +2). Cuando te quedes con 1 carta, pulsa{' '}
                <strong>¡UNO!</strong> (tecla <strong>U</strong>) para evitar ser pillado.
              </p>
            </div>

            <div>
              <h3 className="font-bold text-slate-100 mb-1">Puntuación de torneo (500 pts)</h3>
              <p className="text-xs text-slate-300 font-mono tabular-nums">
                0–9 = su valor · DROP / REVERSE / +2 = 20 pts · NAT / DDOS +4 = 50 pts
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Selector list */}
            <div className="md:col-span-5 space-y-1.5">
              {ENCYCLOPEDIA_ENTRIES.map((entry) => {
                const active = entry.id === selectedEntry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSelectedId(entry.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-800 border-blue-400 text-white'
                        : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                    }`}
                  >
                    <div>{entry.title}</div>
                    <div className="font-mono text-[10px] opacity-75 mt-0.5">
                      {entry.portOrTag}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Detail view */}
            <div className="md:col-span-7 rounded-xl bg-slate-900/90 border border-slate-800 p-4 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start gap-4">
                  <UnoCard
                    card={{
                      id: `gloss-${selectedEntry.id}`,
                      color: selectedEntry.previewColor,
                      value: selectedEntry.previewValue,
                    }}
                    size="sm"
                    colorblindMode={colorblindMode}
                  />
                  <div>
                    <h3 className="font-display text-2xl font-bold text-slate-100 leading-tight">
                      {selectedEntry.title}
                    </h3>
                    <span className="font-mono text-xs text-amber-300">
                      {selectedEntry.portOrTag}
                    </span>
                    <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                      {selectedEntry.summary}
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-3 text-xs leading-relaxed">
                  <div className="rounded-lg bg-slate-950/70 border border-slate-800 p-3">
                    <div className="font-bold text-slate-200 mb-0.5">En redes reales</div>
                    <p className="text-slate-400">{selectedEntry.realWorld}</p>
                  </div>
                  <div className="rounded-lg bg-emerald-950/30 border border-emerald-800/50 p-3">
                    <div className="font-bold text-emerald-300 mb-0.5">Cómo se mitiga</div>
                    <p className="text-slate-300">{selectedEntry.mitigation}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-sm cursor-pointer"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};
