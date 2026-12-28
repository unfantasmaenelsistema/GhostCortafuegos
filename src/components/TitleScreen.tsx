import React from 'react';
import { BookOpen, Play, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { UnoCard } from './UnoCard';
import { Card } from '../game/types';

interface TitleScreenProps {
  hasSave: boolean;
  onQuickStart: () => void;
  onContinue: () => void;
  onOpenSetup: () => void;
  onOpenRules: () => void;
}

const SHOWCASE_CARDS: Array<{ card: Card; rotate: number; tx: number; ty: number }> = [
  { card: { id: 'sc-red', color: 'red', value: 'skip' }, rotate: -18, tx: -102, ty: 18 },
  { card: { id: 'sc-blue', color: 'blue', value: 'reverse' }, rotate: -7, tx: -36, ty: 2 },
  { card: { id: 'sc-wild4', color: 'wild', value: 'wild4' }, rotate: 4, tx: 30, ty: 0 },
  { card: { id: 'sc-green', color: 'green', value: 'draw2' }, rotate: 16, tx: 96, ty: 16 },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave,
  onQuickStart,
  onContinue,
  onOpenSetup,
  onOpenRules,
}) => {
  return (
    <div className="relative h-full w-full cyber-table-surface flex flex-col items-center justify-center overflow-hidden px-4 py-8">
      {/* Dynamic subtle ambient halo behind centerpiece */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(220,38,38,0.16) 0%, rgba(37,99,235,0.14) 40%, transparent 72%)',
        }}
      />

      {/* Faint rotating tactical orbit ring */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[440px] h-[440px] sm:w-[540px] sm:h-[540px] opacity-25"
      >
        <svg viewBox="0 0 300 300" className="w-full h-full direction-orbit-cw">
          <circle
            cx="150"
            cy="150"
            r="138"
            fill="none"
            stroke="#94a3b8"
            strokeWidth="1"
            strokeDasharray="10 14"
          />
          <circle
            cx="150"
            cy="150"
            r="116"
            fill="none"
            stroke="#475569"
            strokeWidth="0.75"
          />
        </svg>
      </div>

      {/* Main stacked focal centerpiece */}
      <main className="relative z-10 flex flex-col items-center text-center max-w-2xl w-full">
        {/* Bespoke inline SVG Title Lockup */}
        <svg
          viewBox="0 0 560 156"
          className="w-full max-w-[440px] sm:max-w-[520px] h-auto drop-shadow-[0_12px_28px_rgba(0,0,0,0.65)]"
          role="img"
          aria-label="FIREWALL UNO"
        >
          <defs>
            <linearGradient id="fw-shield" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="52%" stopColor="#dc2626" />
              <stop offset="100%" stopColor="#991b1b" />
            </linearGradient>
          </defs>
          {/* Classic tilted UNO oval plate behind letters */}
          <ellipse
            cx="280"
            cy="80"
            rx="212"
            ry="60"
            fill="url(#fw-shield)"
            stroke="#f8fafc"
            strokeWidth="6"
            transform="rotate(-5 280 80)"
          />
          <ellipse
            cx="280"
            cy="80"
            rx="198"
            ry="50"
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="2"
            transform="rotate(-5 280 80)"
          />
          {/* Top wordmark */}
          <text
            x="280"
            y="67"
            textAnchor="middle"
            fontFamily="Barlow Condensed, sans-serif"
            fontWeight="800"
            fontStyle="italic"
            fontSize="44"
            letterSpacing="4"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth="5"
            paintOrder="stroke fill"
            transform="rotate(-5 280 80)"
          >
            FIREWALL
          </text>
          {/* Main UNO emblem */}
          <text
            x="282"
            y="122"
            textAnchor="middle"
            fontFamily="Barlow Condensed, sans-serif"
            fontWeight="800"
            fontStyle="italic"
            fontSize="74"
            letterSpacing="2"
            fill="#facc15"
            stroke="#0f172a"
            strokeWidth="8"
            paintOrder="stroke fill"
            transform="rotate(-5 280 80)"
          >
            UNO
          </text>
        </svg>

        {/* Subtle 4-protocol legend */}
        <p className="mt-2 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs font-mono text-slate-400">
          <span className="text-red-400 font-semibold">HTTP</span>
          <span aria-hidden="true">·</span>
          <span className="text-blue-400 font-semibold">TCP</span>
          <span aria-hidden="true">·</span>
          <span className="text-emerald-400 font-semibold">SSH</span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-300 font-semibold">DNS</span>
          <span aria-hidden="true">·</span>
          <span className="text-slate-300">108 cartas oficiales</span>
        </p>

        {/* Hero fanned card centerpiece */}
        <div
          className="relative h-[168px] sm:h-[205px] w-full flex items-center justify-center my-6 sm:my-8"
          aria-hidden="true"
        >
          {SHOWCASE_CARDS.map(({ card, rotate, tx, ty }, idx) => (
            <div
              key={card.id}
              className="absolute transition-transform duration-300 ease-out hover:-translate-y-4"
              style={{
                transform: `translate(${tx}px, ${ty}px) rotate(${rotate}deg)`,
                zIndex: idx + 1,
              }}
            >
              <UnoCard card={card} size="md" />
            </div>
          ))}
        </div>

        {/* Primary CTA cluster */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          {hasSave && (
            <button
              type="button"
              onClick={onContinue}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-sm sm:text-base shadow-[0_8px_24px_rgba(250,204,21,0.3)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              Continuar partida
            </button>
          )}

          <button
            type="button"
            data-start="true"
            onClick={onQuickStart}
            className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm sm:text-base shadow-[0_8px_24px_rgba(220,38,38,0.42)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4 fill-current" />
            {hasSave ? 'Partida rápida' : 'Jugar ahora'}
          </button>

          <button
            type="button"
            onClick={onOpenSetup}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600/80 text-slate-100 font-semibold text-sm sm:text-base transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Configurar mesa
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenRules}
          className="mt-5 inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-100 underline-offset-4 hover:underline transition-colors cursor-pointer whitespace-nowrap"
        >
          <BookOpen className="w-4 h-4" />
          Reglas y puntuación oficial
        </button>
      </main>

      {/* Bottom borderless control hint */}
      <footer className="absolute bottom-4 inset-x-0 text-center text-xs text-slate-500 pointer-events-none px-4">
        Enter / Espacio Jugar · U ¡UNO! · M Silenciar · Esc Pausa
      </footer>
    </div>
  );
};
