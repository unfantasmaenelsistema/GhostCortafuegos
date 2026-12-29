import React from 'react';
import { ATTACKS, DEFENSES, FAMILIES, MARKS } from '../game/data';
import { info } from '../game/engine';
import { AttackIcon, DefenseIcon, FamilyIcon, MarkIcon } from './icons';

const MARK_STYLE = { cifrado: 'text-emerald-300', interno: 'text-sky-200', claro: 'text-rose-300' };

interface FaceProps {
  card: string;
  big?: boolean;
}

/** Cara de una carta, con el aspecto de una regla de cortafuegos */
export const CardFace: React.FC<FaceProps> = ({ card, big }) => {
  const c = info(card);
  const size = big ? 'w-[128px] h-[164px] sm:w-[148px] sm:h-[190px]' : 'w-[88px] h-[120px] sm:w-[104px] sm:h-[138px]';
  const small = big ? 'text-xs sm:text-sm' : 'text-[11px] sm:text-xs';
  const base = `${size} shrink-0 flex flex-col rounded-md overflow-hidden text-left bg-[#111d30]`;
  if (c.kind === 'service') {
    const { name, port, family, mark } = c.service;
    return (
      <span className={base} style={{ boxShadow: `inset 0 0 0 1.5px ${FAMILIES[family].color}` }}>
        <span className="flex items-center gap-1.5 px-2 py-1" style={{ background: `${FAMILIES[family].color}2e` }}>
          <FamilyIcon family={family} size={big ? 18 : 14} />
          <span className={`${small} leading-tight font-semibold truncate`}>{{ web: 'Web', correo: 'Correo', remoto: 'Remoto', datos: 'Datos' }[family]}</span>
        </span>
        <span className="flex-1 flex flex-col justify-center px-2 min-h-0">
          <span className={`font-mono font-bold leading-none ${big ? 'text-4xl' : 'text-2xl'}`}>{port}</span>
          <span className={`font-semibold leading-tight mt-1.5 ${big ? 'text-lg' : 'text-[13px] sm:text-sm'}`}>{name}</span>
        </span>
        <span className={`flex items-center gap-1 px-2 pb-1.5 font-semibold ${small} ${MARK_STYLE[mark]}`}>
          <MarkIcon mark={mark} size={big ? 16 : 13} /> {MARKS[mark].name}
        </span>
      </span>
    );
  }
  const attack = c.kind === 'attack';
  const data = c.kind === 'attack' ? ATTACKS[c.id] : DEFENSES[c.id];
  return (
    <span className={`${base} px-2 py-1.5 ${attack ? 'bg-[#3b1220] text-rose-100' : 'bg-[#0d3128] text-emerald-50'}`} style={{ boxShadow: `inset 0 0 0 1.5px ${attack ? '#fb7185' : '#34d399'}` }}>
      <span className={`flex items-center gap-1.5 font-semibold ${small}`}>{attack ? 'Ataque' : 'Defensa'}</span>
      <span className="flex-1 flex flex-col justify-center gap-1.5 min-h-0">
        {c.kind === 'attack' ? <AttackIcon id={c.id} size={big ? 40 : 28} /> : <DefenseIcon size={big ? 40 : 28} />}
        <span className={`font-semibold leading-tight ${big ? 'text-lg' : 'text-[13px] sm:text-sm'}`}>{data.name.replaceAll('-', '\u2011')}</span>
      </span>
      <span className={`flex items-center gap-1 leading-tight ${small}`}>
        {c.kind === 'attack' ? (
          <>
            <FamilyIcon family={ATTACKS[c.id].family} size={big ? 16 : 13} /> Sobre {{ web: 'web', correo: 'correo', remoto: 'remoto', datos: 'datos' }[ATTACKS[c.id].family]}
          </>
        ) : (
          `Para ${ATTACKS[DEFENSES[c.id].stops].name}`
        )}
      </span>
    </span>
  );
};
