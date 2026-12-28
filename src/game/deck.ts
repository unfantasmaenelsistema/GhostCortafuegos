import { ALL_COLORS, Card, CardColor, CardValue } from './types';

const NUMBER_VALUES: CardValue[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const ACTION_VALUES: CardValue[] = ['skip', 'reverse', 'draw2'];

/**
 * Generates the exact official 108-card UNO deck themed for FIREWALL UNO:
 * - 4 colors × 25 cards = 100 colored cards:
 *   - 1 × '0'
 *   - 2 × '1'..'9' (18)
 *   - 2 × 'skip' (DROP)
 *   - 2 × 'reverse' (REVERSE PROXY)
 *   - 2 × 'draw2' (SYN FLOOD +2)
 * - 8 black wild cards:
 *   - 4 × 'wild' (NAT / PROTOCOL SWITCH)
 *   - 4 × 'wild4' (DDOS +4)
 */
export function createOfficialDeck(): Card[] {
  const deck: Card[] = [];
  let seq = 0;

  for (const color of ALL_COLORS) {
    // 1 zero per color
    deck.push({ id: `${color}-0-${seq++}`, color, value: '0' });

    // 2 of each 1-9 per color
    for (const num of NUMBER_VALUES) {
      deck.push({ id: `${color}-${num}-${seq++}`, color, value: num });
      deck.push({ id: `${color}-${num}-${seq++}`, color, value: num });
    }

    // 2 of each action card per color
    for (const action of ACTION_VALUES) {
      deck.push({ id: `${color}-${action}-${seq++}`, color, value: action });
      deck.push({ id: `${color}-${action}-${seq++}`, color, value: action });
    }
  }

  // 4 NAT / PROTOCOL SWITCH wilds
  for (let i = 0; i < 4; i++) {
    deck.push({ id: `wild-nat-${seq++}`, color: 'wild', value: 'wild' });
  }

  // 4 DDOS +4 wild draw fours
  for (let i = 0; i < 4; i++) {
    deck.push({ id: `wild-ddos4-${seq++}`, color: 'wild', value: 'wild4' });
  }

  return deck;
}

/** Fisher-Yates unbiased shuffle returning a new array. */
export function shuffleCards<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/** Official UNO scoring value for a card left in an opponent's hand. */
export function getCardPoints(card: Card): number {
  if (card.value === 'wild' || card.value === 'wild4') return 50;
  if (card.value === 'skip' || card.value === 'reverse' || card.value === 'draw2') return 20;
  return parseInt(card.value, 10);
}

/** Sum of points for a hand. */
export function getHandPoints(hand: readonly Card[]): number {
  let sum = 0;
  for (const card of hand) {
    sum += getCardPoints(card);
  }
  return sum;
}

/** Display title for a card (concise cybersecurity name). */
export function getCardDisplayName(value: CardValue): string {
  switch (value) {
    case 'skip':
      return 'DROP';
    case 'reverse':
      return 'REVERSE PROXY';
    case 'draw2':
      return 'SYN FLOOD +2';
    case 'wild':
      return 'NAT SWITCH';
    case 'wild4':
      return 'DDOS +4';
    default:
      return value;
  }
}

/** Short corner label for miniature indices. */
export function getCardShortLabel(value: CardValue): string {
  switch (value) {
    case 'skip':
      return '⊘';
    case 'reverse':
      return '⇄';
    case 'draw2':
      return '+2';
    case 'wild':
      return 'NAT';
    case 'wild4':
      return '+4';
    default:
      return value;
  }
}

/** Human-readable description of a card for aria-labels and tooltips. */
export function getCardAccessibleName(card: Card): string {
  const colorLabel: Record<CardColor | 'wild', string> = {
    red: 'Rojo Firewall',
    blue: 'Azul TCP',
    green: 'Verde SSH',
    yellow: 'Amarillo DNS',
    wild: 'Comodín',
  };
  return `${getCardDisplayName(card.value)} (${colorLabel[card.color]})`;
}

export function isActionCard(card: Card): boolean {
  return (
    card.value === 'skip' ||
    card.value === 'reverse' ||
    card.value === 'draw2' ||
    card.value === 'wild' ||
    card.value === 'wild4'
  );
}

export function isWildCard(card: Card): boolean {
  return card.color === 'wild';
}
