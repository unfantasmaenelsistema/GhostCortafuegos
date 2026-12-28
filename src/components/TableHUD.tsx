import React from 'react';
import { Bot, ShieldAlert, User } from 'lucide-react';
import { COLORBLIND_SYMBOLS } from '../game/education';
import { UnoCardBack } from './UnoCard';
import { BOT_PROFILE_META, PROTOCOL_META, Player } from '../game/types';

const AVATAR_ACCENTS = [
  { bg: 'bg-blue-600', border: 'border-blue-400' },
  { bg: 'bg-red-600', border: 'border-red-400' },
  { bg: 'bg-emerald-600', border: 'border-emerald-400' },
  { bg: 'bg-amber-500', border: 'border-amber-300' },
];

export type SeatPosition = 'top' | 'left' | 'right';

interface OpponentSeatProps {
  player: Player;
  playerIndex: number;
  isActive: boolean;
  position: SeatPosition;
  showScore: boolean;
  canCatch: boolean;
  onCatch: (targetIndex: number) => void;
  activeColorHex: string;
  compact?: boolean;
}

export const OpponentSeat: React.FC<OpponentSeatProps> = ({
  player,
  playerIndex,
  isActive,
  position,
  showScore,
  canCatch,
  onCatch,
  activeColorHex,
  compact = false,
}) => {
  const accent = AVATAR_ACCENTS[player.avatarIndex % AVATAR_ACCENTS.length];
  const visibleBacks = Math.min(player.hand.length, 7);
  const cardOverlap = position === 'top' ? -24 : -26;
  const profileLabel =
    player.kind === 'cpu' && player.botProfile
      ? BOT_PROFILE_META[player.botProfile].label
      : null;

  return (
    <div
      className={`relative flex flex-col items-center ${compact ? 'gap-1' : 'gap-1.5'} select-none transition-transform duration-200 ${
        isActive ? 'scale-[1.03]' : 'opacity-90'
      }`}
      data-testid={`seat-${player.id}`}
    >
      {/* Fanned mini card backs (full size on desktop / non-compact) */}
      {!compact && visibleBacks > 0 && (
        <div
          className="order-2 flex items-center justify-center"
          style={{ minHeight: '52px' }}
          aria-hidden="true"
        >
          {Array.from({ length: visibleBacks }).map((_, idx) => {
            const center = (visibleBacks - 1) / 2;
            const offset = idx - center;
            return (
              <div
                key={idx}
                style={{
                  marginLeft: idx === 0 ? 0 : `${cardOverlap}px`,
                  transform: `rotate(${offset * 5}deg) translateY(${Math.abs(offset) * 1.5}px)`,
                  zIndex: idx,
                }}
              >
                <UnoCardBack size="xs" />
              </div>
            );
          })}
        </div>
      )}

      {/* Player plaque */}
      <div
        className={`relative order-1 flex items-center ${
          compact ? 'gap-1.5 px-2 py-1 rounded-lg' : 'gap-2.5 px-3 py-1.5 rounded-xl'
        } bg-[#0f172a] border transition-all duration-200 shadow-lg ${
          isActive ? 'border-white/85' : 'border-slate-700/80'
        }`}
        style={
          isActive
            ? {
                boxShadow: `0 0 18px ${activeColorHex}66, 0 6px 16px rgba(0,0,0,0.55)`,
              }
            : undefined
        }
      >
        <div
          className={`${compact ? 'w-6 h-6' : 'w-7 h-7 sm:w-8 sm:h-8'} rounded-full flex items-center justify-center text-white shrink-0 border ${accent.bg} ${accent.border}`}
          aria-hidden="true"
        >
          {player.kind === 'cpu' ? (
            <Bot className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
          ) : (
            <User className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
          )}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1">
            <span
              className={`${
                compact ? 'text-[11px] max-w-[68px]' : 'text-xs sm:text-sm max-w-[92px] sm:max-w-[120px]'
              } font-bold text-slate-100 truncate`}
            >
              {player.name}
            </span>
            {isActive && !compact && (
              <span className="font-mono text-[10px] font-bold text-amber-300 shrink-0">
                TURNO
              </span>
            )}
          </div>
          <div
            className={`flex items-center gap-1 ${
              compact ? 'text-[10px]' : 'text-[11px] gap-1.5'
            } font-mono text-slate-400 tabular-nums whitespace-nowrap`}
          >
            <span className="text-slate-200 font-semibold">
              {compact
                ? `${player.hand.length}`
                : `${player.hand.length} carta${player.hand.length === 1 ? '' : 's'}`}
            </span>
            {compact && <span aria-hidden="true" className="text-slate-500">cartas</span>}
            {showScore && !compact && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-amber-300">{player.score} pts</span>
              </>
            )}
          </div>
          {profileLabel && !compact && (
            <div className="text-[10px] text-slate-500 leading-none mt-0.5 hidden sm:block">
              {profileLabel}
            </div>
          )}
        </div>
      </div>

      {/* Protected UNO indicator */}
      {player.hand.length === 1 && player.calledUno && !player.unoVulnerable && (
        <span className="order-3 font-display font-extrabold italic text-xs tracking-wider text-amber-300 bg-red-600 border border-white/70 px-2 py-0.5 rounded-md shadow">
          ¡UNO!
        </span>
      )}

      {/* Catch button when rival forgot to call UNO! */}
      {canCatch && player.unoVulnerable && player.hand.length === 1 && (
        <button
          type="button"
          onClick={() => onCatch(playerIndex)}
          className="order-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white font-display font-extrabold text-sm tracking-wide border-2 border-amber-300 shadow-[0_0_16px_rgba(239,68,68,0.7)] cursor-pointer animate-bounce whitespace-nowrap"
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          ¡PILLADO! (+2)
        </button>
      )}
    </div>
  );
};

interface ActiveColorIndicatorProps {
  color: 'red' | 'blue' | 'green' | 'yellow';
  direction: 1 | -1;
  colorblindMode?: boolean;
}

export const ActiveColorIndicator: React.FC<ActiveColorIndicatorProps> = ({
  color,
  direction,
  colorblindMode = false,
}) => {
  const meta = PROTOCOL_META[color];
  return (
    <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
      <span
        className="w-3.5 h-3.5 rounded-sm border border-white/70 shrink-0 flex items-center justify-center text-[9px] leading-none font-bold"
        style={{
          backgroundColor: meta.bgHex,
          color: color === 'yellow' ? '#1c1917' : '#ffffff',
        }}
        aria-hidden="true"
      >
        {colorblindMode ? COLORBLIND_SYMBOLS[color] : ''}
      </span>
      <span className="font-semibold text-slate-100">{meta.label}</span>
      <span aria-hidden="true" className="text-slate-600">·</span>
      <span className="text-slate-400">{meta.protocol}</span>
      <span aria-hidden="true" className="text-slate-600">·</span>
      <span className="text-slate-400">
        {direction === 1 ? '↻ Horario' : '↺ Antihorario'}
      </span>
    </div>
  );
};
