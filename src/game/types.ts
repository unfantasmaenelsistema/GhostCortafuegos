export type CardColor = 'red' | 'blue' | 'green' | 'yellow';
export type CardValue =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | 'skip'
  | 'reverse'
  | 'draw2'
  | 'wild'
  | 'wild4';

export interface Card {
  id: string;
  color: CardColor | 'wild';
  value: CardValue;
}

export type PlayerKind = 'human' | 'cpu';
export type BotProfile = 'rookie' | 'soc' | 'redteam';
export type BotSpeed = 'normal' | 'fast';

export interface PlayerConfig {
  id: string;
  name: string;
  kind: PlayerKind;
  botProfile?: BotProfile;
}

export interface PlayerStats {
  attacksBlocked: number;
  auditsCorrect: number;
  auditsTotal: number;
  quizCorrect: number;
  quizTotal: number;
  cardsDefended: number;
  catchesMade: number;
}

export interface Player extends PlayerConfig {
  hand: Card[];
  score: number;
  calledUno: boolean;
  /** True when the player dropped to 1 card and hasn't pressed UNO yet (vulnerable to catch). */
  unoVulnerable: boolean;
  /** Optional avatar theme index for consistent color accents */
  avatarIndex: number;
  stats: PlayerStats;
}

export type GameMode = 'single' | 'tournament';
export type DrawRule = 'official' | 'until_playable';

export interface GameConfig {
  players: PlayerConfig[];
  mode: GameMode;
  targetScore: number; // 500 for tournament
  stacking: boolean;
  drawRule: DrawRule;
  rule70: boolean;
  learningMode: boolean;
  quizDefense: boolean;
  colorblindMode: boolean;
  botSpeed: BotSpeed;
}

export type GamePhase =
  | 'playing'
  | 'awaiting_wild_color'
  | 'awaiting_drawn_play'
  | 'awaiting_challenge'
  | 'awaiting_swap_target'
  | 'pass_device'
  | 'round_over'
  | 'game_over';

export interface PendingChallenge {
  attackerIndex: number;
  defenderIndex: number;
  /** Color that was active immediately before the attacker played DDOS +4 */
  previousColor: CardColor;
  /** Whether the attacker actually held at least one card of previousColor before playing +4 */
  attackerBluffed: boolean;
  /** One sample matching card revealed if the attacker bluffed */
  bluffEvidenceCard?: Card | null;
  /** New color selected by the attacker */
  chosenColor: CardColor;
  drawCount: number;
}

export interface AuditReport {
  id: number;
  attackerName: string;
  defenderName: string;
  previousColor: CardColor;
  wasBluff: boolean;
  evidenceCard: Card | null;
  penaltyCards: number;
  penalizedName: string;
}

export interface LogEntry {
  id: number;
  text: string;
  color?: CardColor | 'wild';
  kind: 'play' | 'draw' | 'attack' | 'uno' | 'system' | 'win';
  timestamp: number;
}

export interface RoundSummary {
  roundNumber: number;
  winnerId: string;
  winnerName: string;
  pointsEarned: number;
  breakdown: Array<{
    playerId: string;
    playerName: string;
    cardsLeft: number;
    cardPoints: number;
    totalScore: number;
    stats: PlayerStats;
  }>;
  isTournamentWinner: boolean;
}

export interface GameState {
  config: GameConfig;
  players: Player[];
  drawPile: Card[];
  discardPile: Card[];
  activeColor: CardColor;
  currentPlayerIndex: number;
  direction: 1 | -1; // 1 = clockwise, -1 = counter-clockwise
  phase: GamePhase;
  roundNumber: number;
  dealerIndex: number;
  pendingDrawCount: number;
  pendingDrawType: 'draw2' | 'wild4' | null;
  pendingChallenge: PendingChallenge | null;
  /** Last resolved DDOS +4 audit result shown as an educational explanation card */
  lastAuditReport: AuditReport | null;
  /** When player plays a wild or wild4, store temporarily until color is chosen */
  pendingWildCard: Card | null;
  /** If true, wild color selection belongs to the opening discard card (player 0 picks) */
  openingWildPick: boolean;
  /** When official draw rule yields a playable card, track its id */
  drawnCardId: string | null;
  /** When player plays 7 under rule70, track pending swap choice */
  pendingSwapPlayerIndex: number | null;
  /** Next human index when phase is pass_device */
  nextHumanIndex: number | null;
  /** Phase to return to after pass_device is dismissed */
  resumePhaseAfterPass: GamePhase;
  lastPlayedByIndex: number | null;
  /** Short diegetic status banner shown over the center table */
  banner: { id: number; text: string; tone: CardColor | 'wild' | 'alert' } | null;
  /** Educational micro-tip triggered by playing special cards in Learning Mode */
  activeTip: { id: number; title: string; text: string; color: CardColor | 'wild' } | null;
  /** Monotonic counter for log/banner ids */
  seq: number;
  log: LogEntry[];
  roundSummary: RoundSummary | null;
  /** True when the player just triggered a reshuffle (for sound/UI cue) */
  reshuffledFlag: number;
  /** Timestamp for save metadata */
  updatedAt: number;
}

export interface ProtocolMeta {
  color: CardColor;
  label: string;
  protocol: string;
  tag: string;
  bgHex: string;
  darkHex: string;
  lightHex: string;
  textOnColor: string;
  glowRgba: string;
}

export const BOT_PROFILE_META: Record<BotProfile, { label: string; desc: string }> = {
  rookie: { label: 'Novato', desc: 'Casual, olvida ¡UNO! a menudo' },
  soc: { label: 'Analista SOC', desc: 'Equilibrado y defensivo' },
  redteam: { label: 'Red Team', desc: 'Agresivo, guarda comodines' },
};

export const PROTOCOL_META: Record<CardColor, ProtocolMeta> = {
  red: {
    color: 'red',
    label: 'Rojo',
    protocol: 'Firewall',
    tag: 'HTTP',
    bgHex: '#dc2626',
    darkHex: '#991b1b',
    lightHex: '#ef4444',
    textOnColor: '#ffffff',
    glowRgba: 'rgba(220, 38, 38, 0.34)',
  },
  blue: {
    color: 'blue',
    label: 'Azul',
    protocol: 'TCP',
    tag: 'BLUE',
    bgHex: '#2563eb',
    darkHex: '#1d4ed8',
    lightHex: '#3b82f6',
    textOnColor: '#ffffff',
    glowRgba: 'rgba(37, 99, 235, 0.34)',
  },
  green: {
    color: 'green',
    label: 'Verde',
    protocol: 'SSH',
    tag: 'CRYPT',
    bgHex: '#16a34a',
    darkHex: '#15803d',
    lightHex: '#22c55e',
    textOnColor: '#ffffff',
    glowRgba: 'rgba(22, 163, 74, 0.34)',
  },
  yellow: {
    color: 'yellow',
    label: 'Amarillo',
    protocol: 'DNS',
    tag: 'ROUTE',
    bgHex: '#eab308',
    darkHex: '#b45309',
    lightHex: '#facc15',
    textOnColor: '#1c1917',
    glowRgba: 'rgba(234, 179, 8, 0.32)',
  },
};

export const ALL_COLORS: CardColor[] = ['red', 'blue', 'green', 'yellow'];

export const EMPTY_STATS: PlayerStats = {
  attacksBlocked: 0,
  auditsCorrect: 0,
  auditsTotal: 0,
  quizCorrect: 0,
  quizTotal: 0,
  cardsDefended: 0,
  catchesMade: 0,
};

export const DEFAULT_CONFIG: GameConfig = {
  players: [
    { id: 'p1', name: 'Tú', kind: 'human' },
    { id: 'p2', name: 'CIPHER-01', kind: 'cpu', botProfile: 'rookie' },
    { id: 'p3', name: 'PROXY-BOT', kind: 'cpu', botProfile: 'soc' },
    { id: 'p4', name: 'ZERO-DAY', kind: 'cpu', botProfile: 'redteam' },
  ],
  mode: 'tournament',
  targetScore: 500,
  stacking: true,
  drawRule: 'official',
  rule70: false,
  learningMode: true,
  quizDefense: true,
  colorblindMode: false,
  botSpeed: 'normal',
};
