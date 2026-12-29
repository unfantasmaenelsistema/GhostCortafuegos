import React from 'react';
import { Building2, Database, Eye, Fish, Globe, KeyRound, Lock, Mail, ShieldCheck, Skull, SquareTerminal, Waves } from 'lucide-react';
import { FAMILIES } from '../game/data';
import type { AttackId, Family, Mark } from '../game/types';

interface IconProps {
  size?: number;
}

const FAMILY_ICON = { web: Globe, correo: Mail, remoto: SquareTerminal, datos: Database };
const MARK_ICON = { cifrado: Lock, interno: Building2, claro: Eye };
const ATTACK_ICON = { ddos: Waves, phishing: Fish, bruta: KeyRound, ransomware: Skull };

export const FamilyIcon: React.FC<IconProps & { family: Family }> = ({ family, size = 16 }) => {
  const Icon = FAMILY_ICON[family];
  return <Icon size={size} color={FAMILIES[family].color} aria-hidden className="shrink-0" />;
};

export const MarkIcon: React.FC<IconProps & { mark: Mark }> = ({ mark, size = 14 }) => {
  const Icon = MARK_ICON[mark];
  return <Icon size={size} aria-hidden className="shrink-0" />;
};

export const AttackIcon: React.FC<IconProps & { id: AttackId }> = ({ id, size = 30 }) => {
  const Icon = ATTACK_ICON[id];
  return <Icon size={size} aria-hidden className="shrink-0" />;
};

export const DefenseIcon: React.FC<IconProps> = ({ size = 30 }) => <ShieldCheck size={size} aria-hidden className="shrink-0" />;

const SHAPES = [<circle cx="10" cy="10" r="7" />, <rect x="3.5" y="3.5" width="13" height="13" rx="1.5" />, <path d="M10 2.5 18 17H2Z" />, <path d="M10 1.5 18.5 10 10 18.5 1.5 10Z" />];

/** Cada puesto se distingue por su forma; el color queda para las familias */
export const TeamBadge: React.FC<IconProps & { p: number }> = ({ p, size = 18 }) => (
  <svg viewBox="0 0 20 20" width={size} height={size} fill="#e2e8f0" aria-hidden="true" className="shrink-0">
    {SHAPES[p]}
  </svg>
);
