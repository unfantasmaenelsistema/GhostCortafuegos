import React, { useState } from 'react';
import { Bot, User, X } from 'lucide-react';
import {
  BOT_PROFILE_META,
  BotProfile,
  BotSpeed,
  DrawRule,
  GameConfig,
  GameMode,
  PlayerConfig,
  PlayerKind,
} from '../game/types';

interface SetupModalProps {
  initialConfig: GameConfig;
  onStart: (config: GameConfig) => void;
  onClose: () => void;
}

const DEFAULT_NAMES = ['Tú', 'CIPHER-01', 'PROXY-BOT', 'ZERO-DAY'];
const DEFAULT_PROFILES: BotProfile[] = ['rookie', 'rookie', 'soc', 'redteam'];

export const SetupModal: React.FC<SetupModalProps> = ({
  initialConfig,
  onStart,
  onClose,
}) => {
  const [playerCount, setPlayerCount] = useState<number>(initialConfig.players.length);
  const [players, setPlayers] = useState<PlayerConfig[]>(() => {
    const base = initialConfig.players.map((p, idx) => ({
      ...p,
      botProfile: p.botProfile ?? DEFAULT_PROFILES[idx] ?? 'soc',
    }));
    while (base.length < 4) {
      const idx = base.length;
      base.push({
        id: `p${idx + 1}`,
        name: DEFAULT_NAMES[idx] ?? `BOT-${idx + 1}`,
        kind: 'cpu',
        botProfile: DEFAULT_PROFILES[idx] ?? 'soc',
      });
    }
    return base;
  });

  const [mode, setMode] = useState<GameMode>(initialConfig.mode);
  const [stacking, setStacking] = useState<boolean>(initialConfig.stacking);
  const [drawRule, setDrawRule] = useState<DrawRule>(initialConfig.drawRule);
  const [rule70, setRule70] = useState<boolean>(initialConfig.rule70);
  const [learningMode, setLearningMode] = useState<boolean>(initialConfig.learningMode ?? true);
  const [quizDefense, setQuizDefense] = useState<boolean>(initialConfig.quizDefense ?? true);
  const [colorblindMode, setColorblindMode] = useState<boolean>(initialConfig.colorblindMode ?? false);
  const [botSpeed, setBotSpeed] = useState<BotSpeed>(initialConfig.botSpeed ?? 'normal');

  const handlePlayerName = (idx: number, value: string) => {
    setPlayers((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, name: value } : p))
    );
  };

  const handleToggleKind = (idx: number, kind: PlayerKind) => {
    setPlayers((prev) =>
      prev.map((p, i) =>
        i === idx
          ? { ...p, kind, botProfile: p.botProfile ?? DEFAULT_PROFILES[idx] ?? 'soc' }
          : p
      )
    );
  };

  const handleBotProfile = (idx: number, profile: BotProfile) => {
    setPlayers((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, botProfile: profile } : p))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const activePlayers = players.slice(0, playerCount).map((p, idx) => ({
      ...p,
      name: p.name.trim() || DEFAULT_NAMES[idx] || `Jugador ${idx + 1}`,
      botProfile: p.kind === 'cpu' ? (p.botProfile ?? 'soc') : undefined,
    }));
    onStart({
      players: activePlayers,
      mode,
      targetScore: 500,
      stacking,
      drawRule,
      rule70,
      learningMode,
      quizDefense,
      colorblindMode,
      botSpeed,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040811]/82 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Configurar partida"
    >
      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-4xl max-h-[94vh] overflow-y-auto cyber-scroll rounded-2xl bg-[#0f172a] border border-slate-700/80 shadow-[0_24px_64px_rgba(0,0,0,0.75)] p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-800">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-wide text-slate-100 leading-none">
              Configurar mesa
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-400">
              Baraja oficial de 108 cartas · Perfiles de IA · Opciones educativas y accesibilidad
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar configuración"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Row 1: Player count + Bot speed */}
        <div className="mt-3.5 grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <section>
            <span className="block text-xs font-semibold text-slate-300 mb-1.5">
              Número de jugadores
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {[2, 3, 4].map((count) => {
                const active = playerCount === count;
                return (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setPlayerCount(count)}
                    className={`py-2 px-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer border ${
                      active
                        ? 'bg-red-600 border-red-500 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {count} jugadores
                  </button>
                );
              })}
            </div>
          </section>

          <section>
            <span className="block text-xs font-semibold text-slate-300 mb-1.5">
              Velocidad de los bots
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setBotSpeed('normal')}
                className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer border ${
                  botSpeed === 'normal'
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                Normal
              </button>
              <button
                type="button"
                onClick={() => setBotSpeed('fast')}
                className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer border ${
                  botSpeed === 'fast'
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                Rápida
              </button>
            </div>
          </section>
        </div>

        {/* Player roster with bot profile selector */}
        <section className="mt-3.5">
          <span className="block text-xs font-semibold text-slate-300 mb-1.5">
            Participantes y dificultad de bots
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {players.slice(0, playerCount).map((player, idx) => (
              <div
                key={player.id}
                className="flex flex-col gap-1.5 rounded-lg bg-slate-900/90 border border-slate-800 px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-slate-500 w-4 shrink-0 tabular-nums">
                    {idx + 1}.
                  </span>
                  <input
                    type="text"
                    value={player.name}
                    maxLength={16}
                    onChange={(e) => handlePlayerName(idx, e.target.value)}
                    aria-label={`Nombre del jugador ${idx + 1}`}
                    className="flex-1 min-w-0 bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:text-white"
                  />
                  <div className="flex items-center gap-0.5 bg-slate-950 p-0.5 rounded-md border border-slate-800 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleKind(idx, 'human')}
                      aria-label={`Jugador ${idx + 1} humano`}
                      className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                        player.kind === 'human'
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <User className="w-3 h-3" />
                      Humano
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleKind(idx, 'cpu')}
                      aria-label={`Jugador ${idx + 1} CPU`}
                      className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                        player.kind === 'cpu'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Bot className="w-3 h-3" />
                      CPU
                    </button>
                  </div>
                </div>

                {player.kind === 'cpu' && (
                  <div className="flex items-center gap-1 pl-6">
                    {(['rookie', 'soc', 'redteam'] as BotProfile[]).map((profile) => {
                      const active = (player.botProfile ?? 'soc') === profile;
                      return (
                        <button
                          key={profile}
                          type="button"
                          onClick={() => handleBotProfile(idx, profile)}
                          title={BOT_PROFILE_META[profile].desc}
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors cursor-pointer border whitespace-nowrap ${
                            active
                              ? 'bg-slate-700 border-amber-400/70 text-amber-200'
                              : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {BOT_PROFILE_META[profile].label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Mode & Draw rule side by side */}
        <div className="mt-3.5 grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <section>
            <span className="block text-xs font-semibold text-slate-300 mb-1.5">
              Modo de partida
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('single')}
                className={`text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                  mode === 'single'
                    ? 'bg-slate-800 border-amber-400/80 text-slate-100'
                    : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:bg-slate-800/60'
                }`}
              >
                <div className="text-xs sm:text-sm font-bold text-slate-100">Ronda única</div>
                <div className="mt-0.5 text-[11px] text-slate-400">Quien vacíe su mano gana.</div>
              </button>
              <button
                type="button"
                onClick={() => setMode('tournament')}
                className={`text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                  mode === 'tournament'
                    ? 'bg-slate-800 border-amber-400/80 text-slate-100'
                    : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:bg-slate-800/60'
                }`}
              >
                <div className="text-xs sm:text-sm font-bold text-slate-100">Torneo 500 pts</div>
                <div className="mt-0.5 text-[11px] text-slate-400">Suma cartas rivales.</div>
              </button>
            </div>
          </section>

          <section>
            <span className="block text-xs font-semibold text-slate-300 mb-1.5">
              Robo de mazo
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDrawRule('official')}
                className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                  drawRule === 'official'
                    ? 'bg-slate-800 border-blue-500 text-slate-100'
                    : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:bg-slate-800/60'
                }`}
              >
                <div className="font-bold text-xs sm:text-sm text-slate-100">Regla oficial</div>
                <div className="mt-0.5 text-[11px]">Robas 1; si sirve, juégala.</div>
              </button>
              <button
                type="button"
                onClick={() => setDrawRule('until_playable')}
                className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                  drawRule === 'until_playable'
                    ? 'bg-slate-800 border-blue-500 text-slate-100'
                    : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:bg-slate-800/60'
                }`}
              >
                <div className="font-bold text-xs sm:text-sm text-slate-100">Hasta poder jugar</div>
                <div className="mt-0.5 text-[11px]">Robas hasta que te sirva.</div>
              </button>
            </div>
          </section>
        </div>

        {/* Rule, Education & Accessibility switches */}
        <section className="mt-3.5 pt-3 border-t border-slate-800">
          <span className="block text-xs font-semibold text-slate-300 mb-2">
            Reglas, aprendizaje y accesibilidad
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            <label className="flex items-center justify-between gap-2 rounded-lg bg-slate-900/70 border border-slate-800 px-3 py-2 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-slate-100">Acumulación (+2/+4)</div>
                <div className="text-[10px] text-slate-400">Encadena ataques iguales.</div>
              </div>
              <input
                type="checkbox"
                checked={stacking}
                onChange={(e) => setStacking(e.target.checked)}
                className="w-4 h-4 accent-red-600 cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-2 rounded-lg bg-slate-900/70 border border-slate-800 px-3 py-2 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-slate-100">Regla 7–0</div>
                <div className="text-[10px] text-slate-400">7 intercambia; 0 rota manos.</div>
              </div>
              <input
                type="checkbox"
                checked={rule70}
                onChange={(e) => setRule70(e.target.checked)}
                className="w-4 h-4 accent-red-600 cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-2 rounded-lg bg-slate-900/70 border border-slate-800 px-3 py-2 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-slate-100">Modo Aprendizaje</div>
                <div className="text-[10px] text-slate-400">Tips reales al jugar cartas.</div>
              </div>
              <input
                type="checkbox"
                checked={learningMode}
                onChange={(e) => setLearningMode(e.target.checked)}
                className="w-4 h-4 accent-emerald-500 cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-2 rounded-lg bg-slate-900/70 border border-slate-800 px-3 py-2 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-slate-100">Trivia defensiva</div>
                <div className="text-[10px] text-slate-400">Responde y mitiga +2 / +4.</div>
              </div>
              <input
                type="checkbox"
                checked={quizDefense}
                onChange={(e) => setQuizDefense(e.target.checked)}
                className="w-4 h-4 accent-blue-500 cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-2 rounded-lg bg-slate-900/70 border border-slate-800 px-3 py-2 cursor-pointer sm:col-span-2">
              <div>
                <div className="text-xs font-semibold text-slate-100">
                  Modo para daltónicos (símbolos ▲ ■ ◆ ●)
                </div>
                <div className="text-[10px] text-slate-400">
                  Añade un símbolo geométrico fijo por cada protocolo en cartas y selector radial.
                </div>
              </div>
              <input
                type="checkbox"
                checked={colorblindMode}
                onChange={(e) => setColorblindMode(e.target.checked)}
                className="w-4 h-4 accent-amber-400 cursor-pointer shrink-0"
              />
            </label>
          </div>
        </section>

        {/* Actions */}
        <div className="mt-4 flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-6 py-2 rounded-lg text-sm font-bold text-white bg-red-600 hover:bg-red-500 transition-colors shadow-md cursor-pointer whitespace-nowrap"
          >
            Iniciar partida
          </button>
        </div>
      </form>
    </div>
  );
};
