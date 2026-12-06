import { useEffect, useState } from 'react';
import type { SeatStatus } from 'coc7-protocol';
import { checkSeats, useTable } from './TableContext';
import { useLocale } from '../i18n/LocaleContext';
import { forgetRoom, savedRooms, type SavedRoom } from './session';
import { isScenarioId } from './scenarios';
import { GHOST_BTN, LABEL } from './styles';

/** What the server says about each remembered seat: 'checking' until it answers, 'unreachable'
 * while it won't (it's asked again until it does). */
function useSeatStatuses(): Map<string, SeatStatus> | 'checking' | 'unreachable' {
  const [answer, setAnswer] = useState<Map<string, SeatStatus> | 'checking' | 'unreachable'>('checking');
  useEffect(() => {
    let cancelled = false;
    let busy = false;
    let timer: number | undefined;
    const ask = () => {
      const seats = savedRooms();
      if (busy || seats.length === 0) return;
      busy = true;
      window.clearTimeout(timer);
      void checkSeats(seats).then((statuses) => {
        busy = false;
        if (cancelled) return;
        if (statuses) setAnswer(new Map(statuses.map((s) => [s.playerId, s])));
        else {
          setAnswer('unreachable');
          timer = window.setTimeout(ask, 3000);
        }
      });
    };
    ask();
    // Coming back to the app (a phone waking up) is when who's at a table has likely changed.
    const onVisibility = () => {
      if (document.visibilityState === 'visible') ask();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);
  return answer;
}

/** The rooms this device has a seat in, each one tap away. Only this device's own: nothing here
 * lists anyone else's rooms. Renders nothing until there is one. */
export default function MyRooms({ onJoinAgain }: { onJoinAgain: (roomCode: string) => void }) {
  const { t } = useLocale();
  const { returnToRoom } = useTable();
  const [rooms, setRooms] = useState(savedRooms);
  const statuses = useSeatStatuses();
  /** The seat whose removal is waiting to be confirmed. */
  const [removing, setRemoving] = useState<string | null>(null);

  if (rooms.length === 0) return null;

  function remove(playerId: string) {
    forgetRoom(playerId);
    setRooms(savedRooms());
    setRemoving(null);
  }

  function row(room: SavedRoom) {
    const status = typeof statuses === 'string' ? undefined : statuses.get(room.playerId);
    const dead = status?.state === 'gone';
    const lost = status?.state === 'seatLost';
    const note =
      status === undefined
        ? statuses === 'unreachable'
          ? t.table.roomUnreachable
          : t.table.roomChecking
        : status.state === 'open'
          ? t.table.roomHere(status.playersHere, status.keeperHere)
          : dead
            ? t.table.roomEnded
            : t.table.roomSeatLost;
    const body = (
      <>
        {/* The action shares the code's line only, so long names below get the whole width. */}
        <span className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className={`font-display text-2xl tracking-widest ${dead ? 'text-paper-dim' : 'text-paper'}`}>
            {room.roomCode}
          </span>
          {!dead && (
            <span className="text-[11px] uppercase tracking-wider text-brass">
              {lost ? t.table.roomJoinAgain : t.table.roomReturn}
            </span>
          )}
        </span>
        <span className={`text-xs ${room.isKeeper ? 'uppercase tracking-wider text-brass' : 'text-paper'}`}>
          {room.isKeeper ? t.table.keeperBadge : room.name}
        </span>
        {isScenarioId(room.scenario) && (
          <span className="text-[11px] uppercase tracking-widest text-paper-dim">{t.scenarios[room.scenario]}</span>
        )}
        <span className={`text-xs ${dead || lost ? 'text-oxblood' : 'text-paper-dim'}`}>{note}</span>
      </>
    );
    const bodyClass = 'flex min-w-0 flex-1 flex-col gap-0.5 px-3 py-2.5 text-left';

    return (
      <li key={room.playerId} className="border border-ink-line">
        <div className="flex">
          {dead ? (
            <div className={bodyClass}>{body}</div>
          ) : (
            <button
              type="button"
              onClick={() => (lost ? onJoinAgain(room.roomCode) : returnToRoom(room))}
              className={`${bodyClass} transition-colors hover:bg-brass/10`}
            >
              {body}
            </button>
          )}
          <button
            type="button"
            aria-label={t.table.roomRemove(room.roomCode)}
            // A seat that still opens is only given up on a second tap; a dead entry goes at once.
            onClick={() => (dead || lost ? remove(room.playerId) : setRemoving(room.playerId))}
            className="w-11 shrink-0 border-l border-ink-line text-lg text-paper-dim transition-colors hover:text-oxblood"
          >
            ×
          </button>
        </div>
        {removing === room.playerId && (
          <div className="flex flex-col gap-2 border-t border-ink-line px-3 py-2.5">
            <p className="text-xs text-paper">{room.isKeeper ? t.table.roomRemoveKeeper : t.table.roomRemovePlayer}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => remove(room.playerId)}
                className="min-h-11 flex-1 border border-oxblood text-xs uppercase tracking-wider text-oxblood transition-colors hover:bg-oxblood hover:text-paper"
              >
                {t.table.roomRemoveYes}
              </button>
              <button
                type="button"
                onClick={() => setRemoving(null)}
                className={`min-h-11 flex-1 text-xs uppercase tracking-wider ${GHOST_BTN}`}
              >
                {t.table.roomRemoveNo}
              </button>
            </div>
          </div>
        )}
      </li>
    );
  }

  return (
    <section className="flex flex-col gap-2">
      <h2 className={LABEL}>{t.table.myRooms}</h2>
      <ul className="flex flex-col gap-2">{rooms.map(row)}</ul>
    </section>
  );
}
