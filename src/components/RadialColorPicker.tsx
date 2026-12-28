import React, { useEffect } from 'react';
import { COLORBLIND_SYMBOLS } from '../game/education';
import { CardColor, PROTOCOL_META } from '../game/types';

interface RadialColorPickerProps {
  onSelect: (color: CardColor) => void;
  title?: string;
  colorblindMode?: boolean;
}

const QUADRANTS: Array<{
  color: CardColor;
  key: string;
  positionClass: string;
  roundedClass: string;
}> = [
  {
    color: 'red',
    key: '1',
    positionClass: 'top-0 left-0',
    roundedClass: 'rounded-tl-full',
  },
  {
    color: 'blue',
    key: '2',
    positionClass: 'top-0 right-0',
    roundedClass: 'rounded-tr-full',
  },
  {
    color: 'yellow',
    key: '3',
    positionClass: 'bottom-0 left-0',
    roundedClass: 'rounded-bl-full',
  },
  {
    color: 'green',
    key: '4',
    positionClass: 'bottom-0 right-0',
    roundedClass: 'rounded-br-full',
  },
];

export const RadialColorPicker: React.FC<RadialColorPickerProps> = ({
  onSelect,
  title = 'Elige el protocolo activo',
  colorblindMode = false,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1') onSelect('red');
      else if (e.key === '2') onSelect('blue');
      else if (e.key === '3') onSelect('yellow');
      else if (e.key === '4') onSelect('green');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onSelect]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#040811]/82 px-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="mb-6 text-center">
        <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-wide text-slate-100">
          {title}
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Pulsa un cuadrante o usa las teclas 1–4
        </p>
      </div>

      {/* Radial 4-quadrant selector */}
      <div className="relative w-64 h-64 sm:w-76 sm:h-76 rounded-full p-2 bg-slate-900 border border-slate-700/80 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
        <div className="relative w-full h-full grid grid-cols-2 grid-rows-2 gap-2.5">
          {QUADRANTS.map(({ color, key, roundedClass }) => {
            const meta = PROTOCOL_META[color];
            const isYellow = color === 'yellow';
            return (
              <button
                key={color}
                type="button"
                onClick={() => onSelect(color)}
                aria-label={`${meta.label} — ${meta.protocol} (tecla ${key})`}
                className={`group relative flex flex-col items-center justify-center ${roundedClass} transition-transform duration-150 ease-out hover:scale-[1.04] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer border-2 border-white/25`}
                style={{
                  background: `linear-gradient(145deg, ${meta.lightHex} 0%, ${meta.bgHex} 62%, ${meta.darkHex} 100%)`,
                }}
              >
                <span
                  className={`font-display text-xl sm:text-2xl font-extrabold tracking-wide leading-none ${
                    isYellow ? 'text-stone-950' : 'text-white'
                  }`}
                >
                  {colorblindMode ? `${COLORBLIND_SYMBOLS[color]} ${meta.label}` : meta.label}
                </span>
                <span
                  className={`font-mono text-[11px] font-bold mt-1 ${
                    isYellow ? 'text-stone-900/80' : 'text-white/90'
                  }`}
                >
                  {meta.protocol}
                </span>
                <span
                  className={`mt-1 text-[10px] font-mono ${
                    isYellow ? 'text-stone-900/65' : 'text-white/65'
                  }`}
                >
                  [{key}]
                </span>
              </button>
            );
          })}
        </div>

        {/* Center hub medallion */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full bg-[#0b1220] border-4 border-slate-100 shadow-lg flex items-center justify-center"
        >
          <span className="font-mono font-bold text-xs text-slate-200 tracking-wider">
            NAT
          </span>
        </div>
      </div>
    </div>
  );
};
