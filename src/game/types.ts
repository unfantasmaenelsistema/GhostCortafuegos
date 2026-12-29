export type Family = 'web' | 'correo' | 'remoto' | 'datos';
export type Mark = 'cifrado' | 'claro' | 'interno';
export type AttackId = 'ddos' | 'phishing' | 'bruta' | 'ransomware';
export type DefenseId = 'filtro' | 'mfa' | 'bloqueo' | 'copias';
export type Level = 'junior' | 'senior' | 'experta';

export interface PlayerSetup {
  name: string;
  cpu: boolean;
}

export interface GameConfig {
  players: PlayerSetup[];
  level: Level;
  /** Riesgo acumulado que termina la partida; con 1 se juega una sola ronda */
  target: number;
  quiz: boolean;
  /** Turnos de la CPU más rápidos */
  fast: boolean;
}

export interface Player extends PlayerSetup {
  /** Identificadores de carta: «tipo-copia», por ejemplo «ssh-2» */
  hand: string[];
  risk: number;
  /** Pierde su próximo turno por un DDoS */
  down: boolean;
}

export type Phase = 'play' | 'drawn' | 'respond' | 'round' | 'over';

export interface LogEntry {
  id: number;
  p: number | null;
  text: string;
}

export interface GameState extends Omit<GameConfig, 'players'> {
  version: 1;
  players: Player[];
  deck: string[];
  /** La última carta es la que está a la vista */
  discard: string[];
  family: Family;
  turn: number;
  phase: Phase;
  /** Carta recién robada, la única que se puede jugar en la fase «drawn» */
  drawn: string | null;
  /** Jugada extra por haber migrado un servicio en claro */
  bonus: boolean;
  attack: { id: AttackId; from: number; to: number } | null;
  round: number;
  starter: number;
  /** Turnos seguidos sin jugar ni robar porque no quedan cartas */
  stalled: number;
  /** Resultado de la última ronda: quién la cerró y cuánto riesgo suma cada puesto */
  result: { closer: number | null; added: number[] } | null;
  asked: string[];
  log: LogEntry[];
  nextLog: number;
}

export type Action =
  | { type: 'play'; card: string; to?: number; family?: Family }
  | { type: 'draw' }
  | { type: 'pass' }
  | { type: 'defend' }
  | { type: 'take' }
  | { type: 'quiz'; id: string; ok: boolean }
  | { type: 'next' };
