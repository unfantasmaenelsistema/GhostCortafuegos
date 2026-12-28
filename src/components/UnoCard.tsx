import React from 'react';
import { getCardAccessibleName, getCardShortLabel } from '../game/deck';
import { COLORBLIND_SYMBOLS } from '../game/education';
import { Card, CardColor, PROTOCOL_META } from '../game/types';

export type CardSize = 'xs' | 'sm' | 'md' | 'lg';

interface SizeSpec {
  w: string;
  h: string;
  frame: string;
  cornerText: string;
  tagText: string;
  numText: string;
  iconSize: string;
  radius: string;
}

const SIZE_MAP: Record<CardSize, SizeSpec> = {
  xs: {
    w: 'w-9',
    h: 'h-13',
    frame: 'p-[2px]',
    cornerText: 'text-[9px]',
    tagText: 'hidden',
    numText: 'text-sm',
    iconSize: 'w-4 h-4',
    radius: 'rounded-[5px]',
  },
  sm: {
    w: 'w-14 sm:w-16',
    h: 'h-20 sm:h-24',
    frame: 'p-[3px]',
    cornerText: 'text-[10px] sm:text-xs',
    tagText: 'text-[6px]',
    numText: 'text-xl sm:text-2xl',
    iconSize: 'w-6 h-6 sm:w-7 sm:h-7',
    radius: 'rounded-lg',
  },
  md: {
    w: 'w-[74px] sm:w-[90px] lg:w-[98px]',
    h: 'h-[112px] sm:h-[136px] lg:h-[148px]',
    frame: 'p-[4px] sm:p-[5px]',
    cornerText: 'text-xs sm:text-sm lg:text-base',
    tagText: 'text-[7px] sm:text-[8px]',
    numText: 'text-3xl sm:text-4xl lg:text-[46px]',
    iconSize: 'w-8 h-8 sm:w-10 sm:h-10 lg:w-11 lg:h-11',
    radius: 'rounded-xl',
  },
  lg: {
    w: 'w-[104px] sm:w-[120px] lg:w-[132px]',
    h: 'h-[156px] sm:h-[180px] lg:h-[198px]',
    frame: 'p-[5px] sm:p-[6px]',
    cornerText: 'text-sm sm:text-base lg:text-lg',
    tagText: 'text-[8px] sm:text-[9px]',
    numText: 'text-5xl sm:text-6xl lg:text-[66px]',
    iconSize: 'w-12 h-12 sm:w-14 sm:h-14',
    radius: 'rounded-2xl',
  },
};

function getColorStyle(color: CardColor | 'wild') {
  if (color === 'wild') {
    return {
      bg: '#111827',
      bgGradient: 'linear-gradient(155deg, #273244 0%, #111827 52%, #090d16 100%)',
      accent: '#f8fafc',
      numColor: '#ffffff',
      tag: 'WILD',
      shadowColor: 'rgba(15, 23, 42, 0.7)',
    };
  }
  const meta = PROTOCOL_META[color];
  return {
    bg: meta.bgHex,
    bgGradient: `linear-gradient(155deg, ${meta.lightHex} 0%, ${meta.bgHex} 58%, ${meta.darkHex} 100%)`,
    accent: meta.bgHex,
    numColor: color === 'yellow' ? '#ca8a04' : meta.bgHex,
    tag: meta.tag,
    shadowColor: meta.darkHex,
  };
}

function CardCenterGlyph({
  card,
  sizeSpec,
  numColor,
}: {
  card: Card;
  sizeSpec: SizeSpec;
  numColor: string;
}) {
  if (card.value === 'skip') {
    return (
      <div className="flex flex-col items-center justify-center leading-none">
        <svg
          viewBox="0 0 48 48"
          className={sizeSpec.iconSize}
          aria-hidden="true"
        >
          <circle cx="24" cy="24" r="18" fill="none" stroke={numColor} strokeWidth="6" />
          <line x1="11.5" y1="36.5" x2="36.5" y2="11.5" stroke={numColor} strokeWidth="6" strokeLinecap="round" />
        </svg>
        <span
          className="font-mono font-bold tracking-wider text-[8px] sm:text-[9px] mt-0.5"
          style={{ color: numColor }}
        >
          DROP
        </span>
      </div>
    );
  }

  if (card.value === 'reverse') {
    return (
      <div className="flex flex-col items-center justify-center leading-none">
        <svg
          viewBox="0 0 48 48"
          className={sizeSpec.iconSize}
          aria-hidden="true"
        >
          <path
            d="M11 19H33L27 12M37 29H15L21 36"
            fill="none"
            stroke={numColor}
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span
          className="font-mono font-bold tracking-wider text-[7px] sm:text-[8px] mt-0.5"
          style={{ color: numColor }}
        >
          PROXY
        </span>
      </div>
    );
  }

  if (card.value === 'draw2') {
    return (
      <div className="relative flex flex-col items-center justify-center leading-none">
        <div className="relative w-10 h-9 sm:w-12 sm:h-10 flex items-center justify-center">
          <div
            className="absolute w-5 h-7 sm:w-6 sm:h-8 rounded-[4px] border-2 border-white shadow-sm -translate-x-1.5 translate-y-0.5 -rotate-8"
            style={{ backgroundColor: numColor }}
          />
          <div
            className="absolute w-5 h-7 sm:w-6 sm:h-8 rounded-[4px] border-2 border-white shadow-sm translate-x-1.5 -translate-y-0.5 rotate-8"
            style={{ backgroundColor: numColor }}
          />
          <span
            className="relative font-display font-extrabold italic text-lg sm:text-xl text-white drop-shadow-[0_1.5px_0_rgba(0,0,0,0.85)]"
          >
            +2
          </span>
        </div>
        <span
          className="font-mono font-bold tracking-wider text-[7px] sm:text-[8px]"
          style={{ color: numColor }}
        >
          SYN
        </span>
      </div>
    );
  }

  if (card.value === 'wild') {
    return (
      <div className="relative flex items-center justify-center w-full h-full">
        <svg viewBox="0 0 80 110" className="w-[88%] h-[88%] drop-shadow-sm" aria-hidden="true">
          <clipPath id={`nat-oval-${card.id}`}>
            <ellipse cx="40" cy="55" rx="31" ry="45" transform="rotate(-14 40 55)" />
          </clipPath>
          <g clipPath={`url(#nat-oval-${card.id})`}>
            <rect x="0" y="0" width="40" height="55" fill="#dc2626" />
            <rect x="40" y="0" width="40" height="55" fill="#2563eb" />
            <rect x="0" y="55" width="40" height="55" fill="#eab308" />
            <rect x="40" y="55" width="40" height="55" fill="#16a34a" />
          </g>
          <ellipse
            cx="40"
            cy="55"
            rx="31"
            ry="45"
            fill="none"
            stroke="#f8fafc"
            strokeWidth="3.5"
            transform="rotate(-14 40 55)"
          />
        </svg>
        <span className="absolute font-mono font-bold text-[10px] sm:text-xs tracking-wider text-white bg-slate-950/85 px-1.5 py-0.5 rounded shadow">
          NAT
        </span>
      </div>
    );
  }

  if (card.value === 'wild4') {
    return (
      <div className="relative flex flex-col items-center justify-center">
        <div className="relative w-12 h-11 sm:w-14 sm:h-12 flex items-center justify-center">
          <span className="absolute left-0.5 top-2.5 w-4 h-6 sm:w-5 sm:h-7 rounded-[3px] border border-white bg-[#16a34a] -rotate-12 shadow-sm" />
          <span className="absolute left-2.5 top-0.5 w-4 h-6 sm:w-5 sm:h-7 rounded-[3px] border border-white bg-[#dc2626] -rotate-3 shadow-sm" />
          <span className="absolute right-2.5 top-0.5 w-4 h-6 sm:w-5 sm:h-7 rounded-[3px] border border-white bg-[#2563eb] rotate-6 shadow-sm" />
          <span className="absolute right-0.5 top-2.5 w-4 h-6 sm:w-5 sm:h-7 rounded-[3px] border border-white bg-[#eab308] rotate-12 shadow-sm" />
          <span
            className="relative z-10 font-display font-extrabold italic text-xl sm:text-2xl text-white leading-none"
            style={{
              WebkitTextStroke: '3px #0f172a',
              paintOrder: 'stroke fill',
              textShadow: '0 2px 3px rgba(0,0,0,0.65)',
            }}
          >
            +4
          </span>
        </div>
        <span className="font-mono font-bold text-[7px] sm:text-[8px] tracking-wider text-slate-900">
          DDOS
        </span>
      </div>
    );
  }

  // Numeric card (0-9) with classic underline for 6 and 9
  const needsBar = card.value === '6' || card.value === '9';
  return (
    <span
      className={`font-display font-extrabold italic leading-none select-none ${sizeSpec.numText} ${
        needsBar ? 'underline decoration-[3px] underline-offset-2' : ''
      }`}
      style={{
        color: numColor,
        textShadow: '2px 2px 0 rgba(15, 23, 42, 0.22)',
      }}
    >
      {card.value}
    </span>
  );
}

export interface UnoCardProps {
  card: Card;
  size?: CardSize;
  playable?: boolean;
  dimmed?: boolean;
  highlighted?: boolean;
  disabled?: boolean;
  colorblindMode?: boolean;
  onClick?: () => void;
  className?: string;
  style?: React.CSSProperties;
  tabIndex?: number;
}

export const UnoCard: React.FC<UnoCardProps> = ({
  card,
  size = 'md',
  playable = false,
  dimmed = false,
  highlighted = false,
  disabled = false,
  colorblindMode = false,
  onClick,
  className = '',
  style,
  tabIndex,
}) => {
  const sizeSpec = SIZE_MAP[size];
  const palette = getColorStyle(card.color);
  const cornerLabel = getCardShortLabel(card.value);
  const isInteractive = Boolean(onClick) && !disabled;

  const frameClasses = [
    'relative inline-flex select-none shrink-0',
    sizeSpec.w,
    sizeSpec.h,
    sizeSpec.radius,
    sizeSpec.frame,
    'bg-gradient-to-br from-white via-slate-100 to-slate-200',
    'shadow-[0_6px_16px_rgba(0,0,0,0.48)]',
    'transition-all duration-150 ease-out',
    playable && !disabled
      ? 'ring-2 ring-white/95 shadow-[0_0_20px_rgba(255,255,255,0.42),0_10px_22px_rgba(0,0,0,0.6)] cursor-pointer'
      : '',
    highlighted
      ? 'ring-2 ring-amber-300 shadow-[0_0_22px_rgba(251,191,36,0.65)]'
      : '',
    dimmed ? 'brightness-65 saturate-75' : '',
    isInteractive
      ? 'hover:z-30 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300'
      : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const innerContent = (
    <span
      className={`relative w-full h-full flex items-center justify-center overflow-hidden ${
        size === 'lg' ? 'rounded-[11px]' : size === 'md' ? 'rounded-[8px]' : 'rounded-[5px]'
      }`}
      style={{ background: palette.bgGradient }}
    >
      {/* Subtle diagonal specular gloss */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.22)_0%,rgba(255,255,255,0.04)_38%,transparent_40%)]"
      />

      {/* Top-left corner index */}
      <span
        className="absolute top-0.5 left-1 sm:top-1 sm:left-1.5 flex items-center leading-none z-10 text-white drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.75)]"
      >
        <span className={`font-display font-extrabold italic ${sizeSpec.cornerText}`}>
          {cornerLabel}
        </span>
      </span>

      {/* Top-right subtle network protocol tag (or colorblind geometric marker) */}
      {size !== 'xs' && (
        <span
          aria-hidden="true"
          className={`absolute top-1 right-1 sm:top-1.5 sm:right-1.5 font-mono font-bold leading-none opacity-90 tracking-wider z-10 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.75)] ${sizeSpec.tagText}`}
        >
          {colorblindMode && card.color !== 'wild'
            ? `${COLORBLIND_SYMBOLS[card.color]} ${palette.tag}`
            : card.value === 'wild4'
              ? 'DDOS'
              : palette.tag}
        </span>
      )}

      {/* Bottom-left bold colorblind symbol for instant glance recognition */}
      {colorblindMode && card.color !== 'wild' && size !== 'xs' && (
        <span
          aria-hidden="true"
          className="absolute bottom-1 left-1.5 z-10 text-[11px] sm:text-xs font-bold leading-none text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
        >
          {COLORBLIND_SYMBOLS[card.color]}
        </span>
      )}

      {/* Classic tilted central oval */}
      {card.value === 'wild' ? (
        <span className="relative z-[1] w-[86%] h-[82%] flex items-center justify-center">
          <CardCenterGlyph card={card} sizeSpec={sizeSpec} numColor={palette.numColor} />
        </span>
      ) : (
        <span
          className="relative z-[1] w-[82%] h-[68%] flex items-center justify-center bg-white rounded-[50%] shadow-[inset_0_2px_6px_rgba(15,23,42,0.16),0_2px_6px_rgba(0,0,0,0.28)]"
          style={{ transform: 'rotate(-20deg)' }}
        >
          <span style={{ transform: 'rotate(20deg)' }} className="flex items-center justify-center">
            <CardCenterGlyph card={card} sizeSpec={sizeSpec} numColor={palette.numColor} />
          </span>
        </span>
      )}

      {/* Bottom-right corner index (inverted) */}
      <span
        className="absolute bottom-0.5 right-1 sm:bottom-1 sm:right-1.5 flex flex-col items-start leading-none rotate-180 z-10 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)]"
        aria-hidden="true"
      >
        <span className={`font-display font-extrabold italic ${sizeSpec.cornerText}`}>
          {cornerLabel}
        </span>
      </span>
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        tabIndex={tabIndex}
        aria-label={getCardAccessibleName(card)}
        title={getCardAccessibleName(card)}
        className={frameClasses}
        style={style}
      >
        {innerContent}
      </button>
    );
  }

  return (
    <div
      className={frameClasses}
      style={style}
      role="img"
      aria-label={getCardAccessibleName(card)}
    >
      {innerContent}
    </div>
  );
};

export interface UnoCardBackProps {
  size?: CardSize;
  className?: string;
  style?: React.CSSProperties;
  label?: string;
}

export const UnoCardBack: React.FC<UnoCardBackProps> = ({
  size = 'md',
  className = '',
  style,
  label,
}) => {
  const sizeSpec = SIZE_MAP[size];
  return (
    <div
      className={[
        'relative inline-flex select-none shrink-0',
        sizeSpec.w,
        sizeSpec.h,
        sizeSpec.radius,
        sizeSpec.frame,
        'bg-gradient-to-br from-slate-200 via-slate-100 to-slate-300',
        'shadow-[0_5px_14px_rgba(0,0,0,0.52)]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={style}
      aria-label={label ?? 'Carta boca abajo'}
    >
      <div
        className={`relative w-full h-full flex items-center justify-center overflow-hidden ${
          size === 'lg' ? 'rounded-[11px]' : size === 'md' ? 'rounded-[8px]' : 'rounded-[5px]'
        } bg-[linear-gradient(155deg,#1e293b_0%,#0f172a_55%,#020617_100%)]`}
      >
        {/* Subtle circuit trace lines */}
        <svg
          viewBox="0 0 80 120"
          className="absolute inset-0 w-full h-full opacity-20 pointer-events-none"
          aria-hidden="true"
        >
          <path d="M0 24H22L30 16H80" fill="none" stroke="#94a3b8" strokeWidth="1" />
          <path d="M0 96H34L44 106H80" fill="none" stroke="#94a3b8" strokeWidth="1" />
          <circle cx="22" cy="24" r="2" fill="#94a3b8" />
          <circle cx="44" cy="106" r="2" fill="#94a3b8" />
        </svg>

        {/* Classic tilted crimson oval on dark back */}
        <div
          className="relative w-[82%] h-[68%] flex items-center justify-center rounded-[50%] bg-[linear-gradient(145deg,#ef4444_0%,#dc2626_55%,#991b1b_100%)] border border-white/25 shadow-[inset_0_2px_6px_rgba(0,0,0,0.35)]"
          style={{ transform: 'rotate(-22deg)' }}
        >
          {size !== 'xs' && (
            <span
              className={`font-display font-extrabold italic tracking-tight text-amber-300 drop-shadow-[0_2px_0_rgba(15,23,42,0.95)] ${
                size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-2xl' : 'text-lg'
              }`}
              style={{ transform: 'rotate(2deg)' }}
            >
              UNO
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
