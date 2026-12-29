import React, { useState } from 'react';
import { ATTACK_RISK, ATTACKS, DEFENSE_RISK, DEFENSES, FAMILIES, FAMILY_IDS, MARKS, SERVICES } from '../game/data';
import { defenseFor, isClear, penalty, winners } from '../game/engine';
import type { Question } from '../game/quiz';
import type { Action, AttackId, DefenseId, Family, GameState, Mark } from '../game/types';
import { btnGhost, btnPrimary, Dialog } from './Dialog';
import { FamilyIcon, MarkIcon, TeamBadge } from './icons';

const option = 'w-full flex items-center gap-3 rounded-lg border border-slate-700 hover:border-cyan-400 px-3.5 py-3 text-left font-semibold';

export const TargetDialog: React.FC<{ game: GameState; attack: AttackId; onPick: (to: number) => void; onClose: () => void }> = ({ game, attack, onPick, onClose }) => (
  <Dialog title={`${ATTACKS[attack].name}: ¿contra quién?`} subtitle={ATTACKS[attack].effect} onClose={onClose}>
    {game.players.map((p, i) =>
      i === game.turn ? null : (
        <button key={i} type="button" className={option} onClick={() => onPick(i)}>
          <TeamBadge p={i} />
          <span className="flex-1">{p.name}</span>
          <span className="text-sm font-normal">
            {p.hand.length} cartas · riesgo {p.risk}
          </span>
        </button>
      )
    )}
  </Dialog>
);

export const FamilyDialog: React.FC<{ defense: DefenseId; onPick: (f: Family) => void; onClose: () => void }> = ({ defense, onPick, onClose }) => (
  <Dialog title={DEFENSES[defense].name} subtitle="Elige con qué familia sigue la mesa" onClose={onClose}>
    <p className="text-sm text-slate-200">{DEFENSES[defense].text} Si te la guardas, para un ataque de {ATTACKS[DEFENSES[defense].stops].name}.</p>
    <div className="grid grid-cols-2 gap-2">
      {FAMILY_IDS.map((f) => (
        <button key={f} type="button" className={option} onClick={() => onPick(f)}>
          <FamilyIcon family={f} size={20} /> {FAMILIES[f].name}
        </button>
      ))}
    </div>
  </Dialog>
);

export const AttackDialog: React.FC<{ game: GameState; canAsk: boolean; onAct: (a: Action) => void; onAsk: () => void }> = ({ game, canAsk, onAct, onAsk }) => {
  const { id, from, to } = game.attack!;
  const victim = game.players[to];
  const shield = defenseFor(id, victim.hand);
  const cards = penalty(id, victim.hand);
  const half = Math.floor(cards / 2);
  return (
    <Dialog
      title={ATTACKS[id].name}
      subtitle={`${game.players[from].name} ataca a ${victim.name}`}
      footer={
        <>
          <button type="button" className={btnGhost} onClick={() => onAct({ type: 'take' })}>
            {id === 'ddos' ? 'Perder el turno' : `Robar ${cards}`}
          </button>
          {canAsk && (
            <button type="button" className={shield ? btnGhost : btnPrimary} onClick={onAsk}>
              Responder una pregunta
            </button>
          )}
          {shield && (
            <button type="button" className={btnPrimary} onClick={() => onAct({ type: 'defend' })}>
              Usar {DEFENSES[ATTACKS[id].stop].name}
            </button>
          )}
        </>
      }
    >
      <p>{ATTACKS[id].text}</p>
      <p className="text-sm text-slate-200">
        {shield ? `Tienes ${DEFENSES[ATTACKS[id].stop].name}: para el ataque y te quitas una carta.` : `Se para con ${DEFENSES[ATTACKS[id].stop].name}, y no lo tienes.`}
        {canAsk && ` Si aciertas la pregunta, ${id === 'ddos' ? 'robas 1 carta en vez de perder el turno' : half ? `robas ${half} en vez de ${cards}` : 'no robas ninguna'}.`}
      </p>
    </Dialog>
  );
};

export const QuizDialog: React.FC<{ q: Question & { shown: string[] }; onDone: (a: Action) => void }> = ({ q, onDone }) => {
  const [answer, setAnswer] = useState<string | null>(null);
  const ok = answer === q.options[0];
  return (
    <Dialog
      title="Pregunta de defensa"
      subtitle={ATTACKS[q.topic].name}
      footer={
        <button type="button" className={btnPrimary} disabled={!answer} onClick={() => onDone({ type: 'quiz', id: q.id, ok })}>
          Continuar
        </button>
      }
    >
      <p className="font-semibold">{q.text}</p>
      <div className="space-y-2">
        {q.shown.map((o) => (
          <button key={o} type="button" data-testid="answer" disabled={answer !== null} onClick={() => setAnswer(o)} className={`w-full text-left rounded-lg border px-3.5 py-2.5 text-sm ${!answer ? 'border-slate-700 hover:border-cyan-400' : o === q.options[0] ? 'border-emerald-400 bg-emerald-950/60' : o === answer ? 'border-rose-400 bg-rose-950/60' : 'border-slate-800 text-slate-300'}`}>
            {o}
          </button>
        ))}
      </div>
      {answer && (
        <p role="status" className="text-sm">
          <strong className={ok ? 'text-emerald-300' : 'text-rose-300'}>{ok ? 'Correcto. ' : 'No es esa. '}</strong>
          {q.why}
        </p>
      )}
    </Dialog>
  );
};

export const RoundDialog: React.FC<{ game: GameState; onNext: () => void; onHome: () => void; onClose?: () => void }> = ({ game, onNext, onHome, onClose }) => {
  const { closer, added } = game.result!;
  const over = game.phase === 'over';
  const win = winners(game).map((i) => game.players[i].name);
  const order = game.players.map((_, i) => i).sort((a, b) => game.players[a].risk - game.players[b].risk);
  return (
    <Dialog
      title={over ? (win.length > 1 ? `Empate: ${win.join(' y ')}` : `Gana ${win[0]}`) : `Fin de la ronda ${game.round}`}
      subtitle={closer === null ? 'No quedaban cartas que robar' : `${game.players[closer].name} se ha quedado sin cartas`}
      onClose={onClose}
      footer={
        over ? (
          <button type="button" className={btnPrimary} onClick={onHome}>
            Nueva partida
          </button>
        ) : (
          <button type="button" className={btnPrimary} onClick={onNext}>
            Siguiente ronda
          </button>
        )
      }
    >
      <table className="w-full text-sm">
        <thead className="text-slate-300">
          <tr>
            <th className="text-left font-medium pb-2">Equipo</th>
            <th className="text-right font-medium pb-2">Cartas</th>
            <th className="text-right font-medium pb-2">En claro</th>
            <th className="text-right font-medium pb-2">Ronda</th>
            <th className="text-right font-medium pb-2">Riesgo</th>
          </tr>
        </thead>
        <tbody>
          {order.map((i) => (
            <tr key={i} data-testid="row" className="border-t border-slate-800">
              <td className="py-2">
                <span className="flex items-center gap-2 font-semibold">
                  <TeamBadge p={i} /> {game.players[i].name}
                </span>
              </td>
              <td className="text-right font-mono">{game.players[i].hand.length}</td>
              <td className="text-right font-mono">{game.players[i].hand.filter(isClear).length}</td>
              <td className="text-right font-mono">+{added[i]}</td>
              <td className="text-right font-mono font-bold">{game.players[i].risk}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-sm text-slate-200">
        {over ? 'Gana quien acumula menos riesgo.' : `Cada carta que te queda suma riesgo. La partida termina cuando alguien llega a ${game.target}, y gana quien tenga menos.`}
      </p>
    </Dialog>
  );
};

export const HelpDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <Dialog title="Cómo se juega" subtitle="Quédate sin cartas antes que nadie" onClose={onClose} wide>
    <ol className="list-decimal pl-5 space-y-1.5 text-sm">
      <li>
        <strong>Juega una carta que coincida</strong> con la que está a la vista en familia o en sello (cifrado, interno o en claro). Si no puedes o no quieres, roba una: si coincide, puedes jugarla.
      </li>
      <li>
        <strong>Migra.</strong> Sobre un servicio en claro, pon su sustituto cifrado (SSH sobre Telnet) y juegas otra vez.
      </li>
      <li>
        <strong>Ataca</strong> a quien elijas. Cada ataque se juega sobre su familia y se para con su defensa.
      </li>
      <li>
        <strong>Usa las defensas de dos formas:</strong> guárdalas para parar un ataque o juégalas en tu turno, sobre cualquier carta, para elegir familia.
      </li>
      <li>
        <strong>Cierra bien.</strong> La última carta no puede ser un servicio en claro.
      </li>
    </ol>
    <p className="text-sm">
      Al cerrar la ronda, cada carta que te queda suma riesgo: {(Object.keys(MARKS) as Mark[]).map((m) => `${MARKS[m].name.toLowerCase()} ${MARKS[m].risk}`).join(', ')}, defensa {DEFENSE_RISK} y ataque {ATTACK_RISK}. Gana quien tenga menos. La CPU no ve las cartas de los demás ni responde preguntas.
    </p>

    <h3 className="font-display text-xl font-bold">Ataques y defensas</h3>
    <ul className="grid sm:grid-cols-2 gap-2 text-sm">
      {(Object.keys(ATTACKS) as AttackId[]).map((a) => (
        <li key={a} className="rounded-lg border border-slate-700 p-3">
          <strong className="flex items-center gap-1.5">
            <FamilyIcon family={ATTACKS[a].family} /> {ATTACKS[a].name}
          </strong>
          <p>{ATTACKS[a].effect}.</p>
          <p className="text-emerald-200 mt-1">
            {DEFENSES[ATTACKS[a].stop].name}. {DEFENSES[ATTACKS[a].stop].text}
          </p>
        </li>
      ))}
    </ul>

    {FAMILY_IDS.map((f) => (
      <section key={f}>
        <h3 className="font-display text-xl font-bold flex items-center gap-2 mb-1.5">
          <FamilyIcon family={f} size={20} /> {FAMILIES[f].name}
        </h3>
        <ul className="text-sm divide-y divide-slate-800">
          {Object.entries(SERVICES)
            .filter(([, s]) => s.family === f)
            .map(([id, s]) => (
              <li key={id} className="py-1.5 flex gap-3">
                <span className="w-12 shrink-0 font-mono font-bold text-right">{s.port}</span>
                <span>
                  <strong>{s.name}</strong>{' '}
                  <span className="inline-flex items-center gap-1 text-slate-300">
                    <MarkIcon mark={s.mark} size={12} /> {MARKS[s.mark].name.toLowerCase()}
                    {s.by && `, se cambia por ${SERVICES[s.by].name}`}
                  </span>
                  <br />
                  {s.text}
                </span>
              </li>
            ))}
        </ul>
      </section>
    ))}
  </Dialog>
);
