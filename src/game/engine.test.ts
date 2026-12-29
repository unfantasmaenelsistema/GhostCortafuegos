import { describe, expect, test } from 'bun:test';
import { cpuAction, planTurn } from './ai';
import { ATTACKS, DEFENSES, MARKS, SERVICES } from './data';
import { apply, cardRisk, createGame, DECK, fits, handRisk, info, migrates, penalty, playable, top, whyNot, winners } from './engine';
import { pickQuestion, QUESTIONS } from './quiz';
import { isValidSave } from './storage';
import type { Action, GameState, Level } from './types';

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

/** Partida preparada: manos y carta a la vista elegidas; el resto queda en el mazo */
function setup(hands: string[][], visible: string, extra: Partial<GameState> = {}): GameState {
  const s = createGame({ players: hands.map((_, i) => ({ name: `J${i + 1}`, cpu: false })), level: 'senior', target: 30, quiz: true, fast: false }, rng(1));
  s.players.forEach((p, i) => (p.hand = [...hands[i]]));
  s.discard = [visible];
  s.deck = DECK.filter((c) => c !== visible && !hands.flat().includes(c));
  const c = info(visible);
  s.family = c.kind === 'service' ? c.service.family : 'web';
  s.turn = 0;
  return Object.assign(s, extra);
}
const go = (s: GameState, ...as: Action[]): GameState =>
  as.reduce((x, a) => {
    const n = apply(x, a, rng(7));
    if (!n) throw new Error(`Jugada ilegal: ${JSON.stringify(a)}`);
    return n;
  }, s);

describe('baraja', () => {
  test('80 cartas distintas y datos coherentes', () => {
    expect(DECK.length).toBe(80);
    expect(new Set(DECK).size).toBe(80);
    expect(new Set(Object.values(SERVICES).map((s) => s.port)).size).toBe(24);
    for (const s of Object.values(SERVICES)) {
      expect(Boolean(s.by)).toBe(s.mark === 'claro');
      if (s.by) {
        expect(SERVICES[s.by].mark).toBe('cifrado');
        expect(SERVICES[s.by].family).toBe(s.family);
      }
    }
    for (const [id, a] of Object.entries(ATTACKS)) expect(DEFENSES[a.stop].stops as string).toBe(id);
  });

  test('reparto: 7 cartas y un servicio a la vista', () => {
    for (let i = 0; i < 50; i++) {
      const s = createGame({ players: Array(4).fill({ name: '', cpu: false }), level: 'junior', target: 1, quiz: false, fast: false }, rng(i));
      expect(s.players.map((p) => p.hand.length)).toEqual([7, 7, 7, 7]);
      expect(info(top(s)).kind).toBe('service');
      expect(s.players.map((p) => p.name)).toEqual(['Equipo 1', 'Equipo 2', 'Equipo 3', 'Equipo 4']);
      expect(isValidSave(s)).toBe(true);
    }
  });

  test('no se repiten nombres', () => {
    const s = createGame({ players: [{ name: 'Ana', cpu: false }, { name: 'Ana', cpu: true }], level: 'junior', target: 1, quiz: false, fast: false });
    expect(s.players.map((p) => p.name)).toEqual(['Ana', 'Ana (2)']);
  });
});

describe('turno', () => {
  test('coincide por familia o por sello', () => {
    expect(fits('ssh-1', 'telnet-1', 'remoto')).toBe(true);
    expect(fits('ftp-1', 'telnet-1', 'remoto')).toBe(true);
    expect(fits('https-1', 'telnet-1', 'remoto')).toBe(false);
    expect(fits('bruta-1', 'telnet-1', 'remoto')).toBe(true);
    expect(fits('ddos-1', 'telnet-1', 'remoto')).toBe(false);
    expect(fits('mfa-1', 'telnet-1', 'remoto')).toBe(true);
    // Sobre un ataque no hay sello que copiar
    expect(fits('ftp-1', 'ddos-1', 'web')).toBe(false);
  });

  test('jugar pasa el turno y no se puede jugar lo que no coincide', () => {
    const s = setup([['rdp-1', 'https-1', 'smb-1'], ['ssh-1', 'ssh-2']], 'telnet-1');
    expect(apply(s, { type: 'play', card: 'https-1' })).toBeNull();
    expect(apply(s, { type: 'play', card: 'ssh-1' })).toBeNull();
    const n = go(s, { type: 'play', card: 'rdp-1' });
    expect([n.turn, top(n), n.players[0].hand.length]).toEqual([1, 'rdp-1', 2]);
    expect(s.players[0].hand.length).toBe(3);
  });

  test('migrar da otra jugada, sin robar', () => {
    const s = setup([['ssh-1', 'rdp-1', 'https-1'], ['smb-1']], 'telnet-1');
    expect(migrates('ssh-1', 'telnet-1')).toBe(true);
    expect(migrates('openvpn-1', 'telnet-1')).toBe(false);
    const n = go(s, { type: 'play', card: 'ssh-1' });
    expect([n.turn, n.bonus]).toEqual([0, true]);
    expect(apply(n, { type: 'draw' })).toBeNull();
    expect(go(n, { type: 'pass' }).turn).toBe(1);
    const m = go(n, { type: 'play', card: 'https-1' });
    expect([m.turn, m.bonus]).toEqual([1, false]);
  });

  test('tras robar solo se puede jugar esa carta', () => {
    const s = setup([['rdp-1', 'smb-1'], ['imap-1']], 'telnet-1');
    s.deck = [...s.deck.filter((c) => c !== 'vnc-1'), 'vnc-1'];
    const n = go(s, { type: 'draw' });
    expect([n.phase, n.drawn]).toEqual(['drawn', 'vnc-1']);
    expect(playable(n)).toEqual(['vnc-1']);
    expect(apply(n, { type: 'play', card: 'rdp-1' })).toBeNull();
    expect(apply(n, { type: 'draw' })).toBeNull();
    expect(go(n, { type: 'pass' }).turn).toBe(1);
    expect(go(n, { type: 'play', card: 'vnc-1' }).turn).toBe(1);
  });

  test('si la robada no coincide, el turno pasa solo', () => {
    const s = setup([['rdp-1', 'smb-1'], ['imap-1']], 'telnet-1');
    s.deck = [...s.deck.filter((c) => c !== 'https-1'), 'https-1'];
    const n = go(s, { type: 'draw' });
    expect([n.turn, n.phase, n.players[0].hand.length]).toEqual([1, 'play', 3]);
  });

  test('la defensa jugada en el turno cambia de familia', () => {
    const s = setup([['mfa-1', 'rdp-1', 'smb-1'], ['imap-1', 'ftp-1']], 'telnet-1');
    expect(apply(s, { type: 'play', card: 'mfa-1' })).toBeNull();
    const n = go(s, { type: 'play', card: 'mfa-1', family: 'correo' });
    expect([n.family, n.turn]).toEqual(['correo', 1]);
    expect(playable(n)).toEqual(['imap-1']);
  });
});

describe('cierre de ronda', () => {
  test('la última carta no puede ir en claro', () => {
    const s = setup([['telnet-2'], ['imap-1']], 'telnet-1');
    expect(whyNot(s, 'telnet-2')).toContain('en claro');
    expect(apply(s, { type: 'play', card: 'telnet-2' })).toBeNull();
  });

  test('cerrar suma el riesgo de cada mano y empieza otra ronda', () => {
    const s = setup([['ssh-1'], ['imap-1', 'ddos-1', 'mfa-1'], ['smb-1', 'https-1']], 'telnet-1');
    const n = go(s, { type: 'play', card: 'ssh-1' });
    expect([n.phase, n.result]).toEqual(['round', { closer: 0, added: [0, 9, 3] }]);
    expect(isValidSave(n)).toBe(true);
    const m = go(n, { type: 'next' });
    expect([m.round, m.players[1].risk, m.players[0].hand.length, m.starter]).toEqual([2, 9, 7, (n.starter + 1) % 3]);
  });

  test('al llegar al límite gana quien tiene menos riesgo, y puede haber empate', () => {
    const s = setup([['ssh-1'], ['imap-1'], ['smb-1']], 'telnet-1');
    s.players[0].risk = 12;
    s.players[1].risk = 28;
    s.players[2].risk = 10;
    const n = go(s, { type: 'play', card: 'ssh-1' });
    expect([n.phase, winners(n)]).toEqual(['over', [0, 2]]);
    expect(apply(n, { type: 'next' })).toBeNull();
  });

  test('una última carta de ataque cierra sin esperar respuesta', () => {
    const s = setup([['bruta-1'], ['bloqueo-1', 'imap-1']], 'telnet-1');
    expect(go(s, { type: 'play', card: 'bruta-1', to: 1 }).phase).toBe('round');
  });

  test('parar un ataque con la última carta también cierra', () => {
    const s = setup([['bruta-1', 'smb-1'], ['bloqueo-1']], 'telnet-1');
    const n = go(s, { type: 'play', card: 'bruta-1', to: 1 }, { type: 'defend' });
    expect(n.result).toEqual({ closer: 1, added: [2, 0] });
  });
});

describe('ataques', () => {
  const attack = (card: string, visible: string, victim: string[]) => go(setup([[card, 'rdp-1', 'rdp-2'], ['imaps-1', 'imaps-2'], victim], visible), { type: 'play', card, to: 2 });

  test('la defensa correcta lo para; otra no', () => {
    const n = attack('phishing-1', 'smtp-1', ['mfa-1', 'ftp-1']);
    expect([n.phase, n.attack?.to]).toEqual(['respond', 2]);
    expect(isValidSave(n)).toBe(true);
    const m = go(n, { type: 'defend' });
    expect([m.players[2].hand, m.turn, top(m)]).toEqual([['ftp-1'], 1, 'phishing-1']);
    expect(apply(attack('phishing-1', 'smtp-1', ['copias-1', 'ftp-1']), { type: 'defend' })).toBeNull();
  });

  test('no se puede atacar a uno mismo ni a quien no existe', () => {
    const s = setup([['bruta-1', 'rdp-1'], ['imap-1']], 'telnet-1');
    for (const to of [0, 5, undefined]) expect(apply(s, { type: 'play', card: 'bruta-1', to })).toBeNull();
  });

  test('daños', () => {
    expect(penalty('bruta', ['ssh-1'])).toBe(1);
    expect(penalty('bruta', ['telnet-1', 'ftp-1'])).toBe(3);
    expect(penalty('bruta', ['telnet-1', 'ftp-1', 'imap-1', 'dns-1', 'http-1'])).toBe(4);
    expect(go(attack('phishing-1', 'smtp-1', ['ftp-1']), { type: 'take' }).players[2].hand.length).toBe(3);
    expect(go(attack('ransomware-1', 'smb-1', ['ftp-1']), { type: 'take' }).players[2].hand.length).toBe(4);
  });

  test('un DDoS quita exactamente un turno', () => {
    let n = go(attack('ddos-1', 'http-1', ['ftp-1', 'ftp-2']), { type: 'take' });
    expect([n.turn, n.players[2].down]).toEqual([1, true]);
    n = go(n, { type: 'draw' });
    if (n.phase === 'drawn') n = go(n, { type: 'pass' });
    expect([n.turn, n.players[2].down]).toEqual([0, false]);
  });

  test('acertar la pregunta reduce el daño y no se repite', () => {
    const n = attack('ransomware-1', 'smb-1', ['ftp-1']);
    const q = pickQuestion(n, 'ransomware')!;
    expect(pickQuestion(n, 'ransomware')!.id).toBe(q.id);
    expect(go(n, { type: 'quiz', id: q.id, ok: true }).players[2].hand.length).toBe(2);
    expect(go(n, { type: 'quiz', id: q.id, ok: false }).players[2].hand.length).toBe(4);
    expect(apply({ ...n, asked: [q.id] }, { type: 'quiz', id: q.id, ok: true })).toBeNull();
    expect(apply({ ...n, quiz: false }, { type: 'quiz', id: q.id, ok: true })).toBeNull();
    const d = go(attack('ddos-1', 'http-1', ['ftp-1']), { type: 'quiz', id: 'd1', ok: true });
    expect([d.players[2].down, d.players[2].hand.length]).toEqual([false, 2]);
  });
});

describe('mazo', () => {
  test('al agotarse se baraja el descarte sin la carta a la vista', () => {
    const s = setup([['rdp-1', 'smb-1'], ['imap-1']], 'telnet-1');
    s.discard = [...s.deck, 'telnet-1'];
    s.deck = [];
    const n = go(s, { type: 'draw' });
    expect([top(n), n.discard.length]).toEqual(['telnet-1', 1]);
    expect(isValidSave(n)).toBe(true);
  });

  test('sin cartas en ninguna parte, la ronda se cierra', () => {
    const s = setup([['rdp-1', 'smb-1'], ['imap-1', 'dns-1']], 'telnet-1');
    s.deck = [];
    const n = go(s, { type: 'draw' }, { type: 'draw' });
    expect([n.phase, n.result?.closer]).toEqual(['round', null]);
  });
});

describe('preguntas', () => {
  test('cuatro por ataque y la longitud no delata la correcta', () => {
    for (const id of Object.keys(ATTACKS)) expect(QUESTIONS.filter((q) => q.topic === id).length).toBe(4);
    const longest = QUESTIONS.filter((q) => q.options.slice(1).every((o) => o.length < q.options[0].length)).length;
    expect(longest).toBeLessThanOrEqual(6);
    for (const q of QUESTIONS) expect(new Set(q.options).size).toBe(3);
  });
});

describe('CPU', () => {
  test('no usa las cartas de los demás', () => {
    const a = setup([['bruta-1', 'ssh-1', 'rdp-1'], ['bloqueo-1', 'imap-1'], ['ftp-1', 'dns-1']], 'telnet-1');
    const b = setup([['bruta-1', 'ssh-1', 'rdp-1'], ['https-1', 'imap-2'], ['mfa-1', 'copias-1']], 'telnet-1');
    for (let i = 0; i < 30; i++) for (const l of ['junior', 'senior', 'experta'] as Level[]) expect(planTurn(a, rng(i), l)).toEqual(planTurn(b, rng(i), l));
  });

  test('partidas completas en todos los niveles: legales, válidas y sin perder cartas', () => {
    for (let g = 0; g < 90; g++) {
      const r = rng(g + 100);
      let s = createGame({ players: Array.from({ length: 2 + (g % 3) }, (_, i) => ({ name: `C${i}`, cpu: true })), level: (['junior', 'senior', 'experta'] as Level[])[g % 3], target: [1, 30, 60][g % 3], quiz: true, fast: false }, r);
      let n = 0;
      while (s.phase !== 'over') {
        const a: Action | null = s.phase === 'round' ? { type: 'next' } : cpuAction(s, r);
        const x: GameState | null = a && apply(s, a, r);
        if (!x) throw new Error(`Bloqueo en la partida ${g}: ${JSON.stringify(a)}`);
        if (x.phase !== 'over' && !isValidSave(JSON.parse(JSON.stringify(x)))) throw new Error(`Guardado no válido en la partida ${g}`);
        s = x;
        if (++n > 5000) throw new Error('No termina');
      }
      expect(Math.max(...s.players.map((p) => p.risk))).toBeGreaterThanOrEqual(s.target);
    }
  });
});

describe('guardado', () => {
  test('rechaza partidas dañadas', () => {
    const ok = createGame({ players: [{ name: 'A', cpu: false }, { name: 'B', cpu: true }], level: 'senior', target: 30, quiz: true, fast: false }, rng(3));
    const bad: ((s: any) => void)[] = [
      (s) => delete s.log,
      (s) => s.players.pop(),
      (s) => s.players[0].hand.pop(),
      (s) => (s.players[0].hand[0] = s.deck[0]),
      (s) => (s.deck[0] = 'toString-1'),
      (s) => (s.phase = 'drawn'),
      (s) => (s.phase = 'respond'),
      (s) => (s.attack = { id: 'ddos', from: 0, to: 1 }),
      (s) => (s.family = 'x'),
      (s) => (s.turn = 7),
      (s) => (s.target = 31),
      (s) => (s.players[1].risk = null),
      (s) => (s.discard = []),
    ];
    for (const f of bad) {
      const c = structuredClone(ok);
      f(c);
      expect(isValidSave(c)).toBe(false);
    }
    for (const v of [null, 3, 'x', [], {}]) expect(isValidSave(v)).toBe(false);
  });

  test('el riesgo de una mano es la suma de sus cartas', () => {
    expect(handRisk(['https-1', 'smb-1', 'ftp-1', 'ddos-1', 'mfa-1'])).toBe(MARKS.cifrado.risk + MARKS.interno.risk + MARKS.claro.risk + cardRisk('ddos-1') + cardRisk('mfa-1'));
  });
});
