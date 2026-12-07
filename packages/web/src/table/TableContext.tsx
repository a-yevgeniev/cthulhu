import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { io, type Socket } from 'socket.io-client';
import {
  SOCKET_EVENTS,
  type CreateRoomResponse,
  type JoinRoomResponse,
  type ResumeRoomResponse,
  type RoomStatusResponse,
  type SeatLossReason,
  type SeatStatus,
  type HandoutChange,
  type LedgerEntry,
  type MusicState,
  type Player,
  type RollAck,
  type RollPrompt,
  type ShownHandout,
  type SetHandoutAck,
  type SetMusicAck,
  type SetSheetAck,
  type SharedSheet,
  type SheetUpdate,
  type TakenCharactersResponse,
} from 'coc7-protocol';
import { useCharacters } from '../CharacterContext';
import { detectAlerts, freshTrack, type KeeperAlert, type PlayerTrack } from './alertRules';
import { toSharedSheet } from '../character';
import type { Difficulty } from 'coc7-engine';
import {
  clearSession,
  inviteCodeFromUrl,
  rememberCharacterId,
  rememberRoom,
  rememberedCharacterId,
  saveSession,
  savedSession,
  type TableSession,
} from './session';

// The shared-table server is a separate long-running process from this static site — it
// cannot run on GitHub Pages. Point this at wherever coc7-server is actually deployed; for
// local development it defaults to the server running on your machine.
const SERVER_URL = import.meta.env.VITE_COC7_SERVER_URL ?? 'http://localhost:4000';

type Status = 'disconnected' | 'connecting' | 'connected';

/** What the server says about a room code typed into the join form. */
export type RoomLookup =
  | { status: 'found'; taken: string[]; scenario: string | null }
  | { status: 'notFound' }
  | { status: 'unreachable' };

interface TableState {
  status: Status;
  roomCode: string | null;
  playerId: string | null;
  isKeeper: boolean;
  players: Player[];
  ledger: LedgerEntry[];
  error: string | null;
  prompt: RollPrompt | null;
  /** What the Keeper has playing, or null before they've picked anything. */
  music: MusicState | null;
  /** The prepared scenario this room was opened for (e.g. "haunting"), if any. */
  scenario: string | null;
  /** The handout images the Keeper has up for the table right now, in the order shown. */
  handouts: ShownHandout[];
  /** Which local Investigator (CharacterContext) this player is playing at the table, if any —
   * purely a client-side convenience so the roll composer can offer that character's own
   * skills/weapons instead of manual entry every time. The server only ever sees a name. */
  selectedCharacterId: string | null;
  /** The room this device is being put back into after a reload, while that's in flight. */
  resumeCode: string | null;
  /** In a room whose connection dropped and is being retried; the room stays on screen. */
  reconnecting: boolean;
  /** The last attempt to get back into a room was refused: the join form explains why it's
   * showing, and offers the code again if only the seat was lost. */
  resumeFailed: { reason: SeatLossReason; roomCode: string } | null;
  /** Keeper only: each player's investigator, by player id, as their device last sent it. */
  sheets: Record<string, SharedSheet>;
  /** Goes up every time the server lets this device into a room, so the player's sheet is sent
   * again after each (re)entry: the server keeps sheets in memory only. */
  entries: number;
  /** Keeper only: rules the players' sheets have just set off, newest first (see alertRules). */
  alerts: KeeperAlert[];
}

interface TableContextValue extends TableState {
  createRoom: (name: string, scenario?: string) => void;
  joinRoom: (roomCode: string, name: string, characterKey: string) => void;
  /** Which investigators are already at that room's table (null if it can't be asked). */
  lookUpRoom: (roomCode: string) => Promise<RoomLookup>;
  /** Take up a seat this device already holds (see `savedRooms`), as the same person. */
  returnToRoom: (session: TableSession) => void;
  /** Leave the room on screen. The seat is kept, so it can be returned to. */
  leaveRoom: () => void;
  selectCharacter: (id: string | null) => void;
  rollSkill: (args: { skill: number; label?: string; difficulty?: Difficulty; modifierDice?: number; secret?: boolean }) => void;
  /** `onEntry` gets the recorded roll once the server has made it, for callers that act on the
   * result (say, setting an NPC's armour from a roll). */
  rollNotation: (
    args: { notation: string; label?: string; secret?: boolean },
    onEntry?: (entry: LedgerEntry) => void,
  ) => void;
  rollSanity: (args: { sanity: number; startingSanity?: number; lostThisSession?: number; loss: string; secret?: boolean }) => void;
  /** Push a failed roll of one's own; the server rolls it again and records it as a new entry. */
  pushRoll: (entryId: string) => void;
  /** Spend Luck on a failed roll of one's own. `onSpent` runs once the server has taken it, for
   * the caller to take the points off the investigator. */
  spendLuck: (entryId: string, points: number, onSpent?: () => void) => void;
  /** Asks a player for a roll. `onSent` runs once the server has passed the request on; if it
   * couldn't (the player is away), the error shows instead. */
  requestRoll: (
    args: { targetPlayerId: string; skillLabel: string; difficulty?: Difficulty; modifierDice?: number },
    onSent?: () => void,
  ) => void;
  /** Keeper only (the server rejects anyone else). Applies locally at once so the controls feel
   * instant, and relays to the room at a throttled rate so dragging a volume slider doesn't
   * flood the socket. */
  setMusic: (music: MusicState) => void;
  /** Keeper only (the server rejects anyone else): put a handout up for everyone (a bundled one by
   * id, or an upload with its picture), take one down, or take them all down. Applies locally at
   * once. */
  changeHandouts: (change: HandoutChange) => void;
  dismissPrompt: () => void;
  clearError: () => void;
  /** Keeper: take one alert off the list, or all of them. */
  dismissAlert: (id: string) => void;
  clearAlerts: () => void;
}

const TableContext = createContext<TableContextValue | null>(null);

const initialState: TableState = {
  status: 'disconnected',
  roomCode: null,
  playerId: null,
  isKeeper: false,
  players: [],
  ledger: [],
  error: null,
  prompt: null,
  music: null,
  scenario: null,
  handouts: [],
  selectedCharacterId: null,
  resumeCode: null,
  reconnecting: false,
  resumeFailed: null,
  sheets: {},
  entries: 0,
  alerts: [],
};

/** How many alerts the Keeper's list keeps. */
const MAX_ALERTS = 20;

/** How long a player's sheet waits after a change before it's sent: tapping − five times sends
 * one update, not five. */
const SHEET_SEND_DELAY_MS = 400;

/** The same step the server applies, so the Keeper's own screen and everyone else's agree. */
function applyHandoutChange(shown: ShownHandout[], change: HandoutChange): ShownHandout[] {
  if (change.type === 'clear') return [];
  if (change.type === 'hide') return shown.filter((h) => h.id !== change.id);
  const at = shown.findIndex((h) => h.id === change.item.id);
  if (at < 0) return [...shown, change.item];
  return shown.map((h, i) => (i === at ? change.item : h));
}

/** Minimum gap between music updates sent to the server while a control is being dragged. */
const MUSIC_EMIT_INTERVAL_MS = 120;

type Entered = Extract<JoinRoomResponse, { ok: true }>;

/** How long to wait for the server to say what has become of this device's seats. It sleeps
 * between sessions, so this has to cover a cold start. */
const STATUS_TIMEOUT_MS = 10_000;

/** Asks about remembered seats over a connection of its own, closed straight after: looking at the
 * list shouldn't keep a connection open (and the server awake). Null if there was no answer. */
export function checkSeats(seats: TableSession[]): Promise<SeatStatus[] | null> {
  return new Promise((resolve) => {
    const socket = io(SERVER_URL, { forceNew: true });
    const finish = (answer: SeatStatus[] | null) => {
      window.clearTimeout(timer);
      socket.disconnect();
      resolve(answer);
    };
    const timer = window.setTimeout(() => finish(null), STATUS_TIMEOUT_MS);
    const payload = { seats: seats.map(({ roomCode, playerId, token }) => ({ roomCode, playerId, token })) };
    socket.emit(SOCKET_EVENTS.roomStatus, payload, (res: RoomStatusResponse) => finish(res.ok ? res.seats : null));
  });
}

export function TableProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<TableState>(() => ({ ...initialState, selectedCharacterId: rememberedCharacterId() }));
  const socketRef = useRef<Socket | null>(null);
  /** Who this device is in the room it's in (or was just in): what to present to the server to be
   * put back after a reload or a dropped connection. Null when not in a room. */
  const sessionRef = useRef<TableSession | null>(null);

  /** The server let us in (created, joined, or resumed): take its picture of the room as ours and
   * remember how to get back. */
  function enterRoom(res: Entered) {
    sessionRef.current = { roomCode: res.roomCode, playerId: res.playerId, token: res.resumeToken };
    saveSession(sessionRef.current);
    rememberRoom({
      ...sessionRef.current,
      isKeeper: res.isKeeper,
      name: res.players.find((p) => p.id === res.playerId)?.name ?? '',
      scenario: res.scenario,
      lastVisit: Date.now(),
    });
    setState((s) => ({
      ...s,
      status: 'connected',
      reconnecting: false,
      resumeCode: null,
      resumeFailed: null,
      error: null,
      roomCode: res.roomCode,
      playerId: res.playerId,
      isKeeper: res.isKeeper,
      players: res.players,
      ledger: res.ledger,
      music: res.music,
      scenario: res.scenario,
      handouts: res.handout.shown,
      sheets: res.sheets ?? {},
      entries: s.entries + 1,
    }));
  }

  /** The server won't take us back (the room is gone, or the seat is). Stop trying; the entry in
   * "my rooms" stays, saying what happened, until the player removes it. */
  function dropSession(reason: SeatLossReason, roomCode: string) {
    sessionRef.current = null;
    clearSession();
    socketRef.current?.disconnect();
    socketRef.current = null;
    setState((s) => ({ ...initialState, selectedCharacterId: s.selectedCharacterId, resumeFailed: { reason, roomCode } }));
  }

  /** Asks to be put back in the session's seat over a connected socket. */
  function resume(socket: Socket) {
    const session = sessionRef.current;
    if (!session) return;
    const { roomCode, playerId, token } = session;
    socket.emit(SOCKET_EVENTS.resumeRoom, { roomCode, playerId, token }, (res: ResumeRoomResponse) => {
      // An answer about a seat we have since walked away from changes nothing.
      if (sessionRef.current !== session) return;
      if (res.ok) enterRoom(res);
      else dropSession(res.reason ?? 'gone', roomCode);
    });
  }

  function ensureSocket(): Socket {
    if (socketRef.current) return socketRef.current;
    const socket = io(SERVER_URL, { autoConnect: true });
    // Fires on the first connection and on every automatic reconnection (a phone waking up, the
    // network coming back). A fresh socket knows nobody, so if we were in a room, say who we are.
    socket.on('connect', () => resume(socket));
    socket.on('disconnect', (reason) => {
      // A deliberate leave (client disconnect) is handled by leaveRoom; anything else is a drop
      // that socket.io is already retrying.
      if (sessionRef.current && reason !== 'io client disconnect') setState((s) => ({ ...s, reconnecting: true }));
    });
    socket.on(SOCKET_EVENTS.playersChanged, (players: Player[]) => {
      setState((s) => ({ ...s, players }));
    });
    socket.on(SOCKET_EVENTS.rollBroadcast, (entry: LedgerEntry) => {
      setState((s) => ({ ...s, ledger: [...s.ledger, entry] }));
    });
    socket.on(SOCKET_EVENTS.rollPrompt, (prompt: RollPrompt) => {
      setState((s) => ({ ...s, prompt }));
    });
    socket.on(SOCKET_EVENTS.musicState, (music: MusicState) => {
      setState((s) => ({ ...s, music }));
    });
    socket.on(SOCKET_EVENTS.handoutChange, (change: HandoutChange) => {
      setState((s) => ({ ...s, handouts: applyHandoutChange(s.handouts, change) }));
    });
    socket.on(SOCKET_EVENTS.sheetUpdate, ({ playerId, sheet }: SheetUpdate) => {
      setState((s) => ({ ...s, sheets: { ...s.sheets, [playerId]: sheet } }));
    });
    socket.on('connect_error', () => {
      // In a room (or on the way back into one) the connection is simply being retried — keep the
      // room on screen with a "reconnecting" note instead of throwing the player back to the form.
      if (sessionRef.current) {
        setState((s) => ({ ...s, reconnecting: true }));
        return;
      }
      setState((s) => ({ ...s, status: 'disconnected', error: `Could not reach the table server at ${SERVER_URL}.` }));
    });
    socketRef.current = socket;
    return socket;
  }

  // On load, go back to the room this device was last in. An invite link to a *different* room
  // means the player came here to join that one instead, so leave the old session alone.
  useEffect(() => {
    const saved = savedSession();
    const invite = inviteCodeFromUrl();
    if (saved && (!invite || invite === saved.roomCode)) {
      sessionRef.current = saved;
      setState((s) => ({ ...s, status: 'connecting', resumeCode: saved.roomCode }));
      ensureSocket();
    }
    return () => {
      socketRef.current?.disconnect();
      // StrictMode runs this cleanup and then the effect again: the next run needs a live socket.
      socketRef.current = null;
    };
  }, []);

  const createRoom = useCallback((name: string, scenario?: string) => {
    setState((s) => ({ ...s, status: 'connecting', error: null, resumeFailed: null }));
    const socket = ensureSocket();
    socket.emit(SOCKET_EVENTS.createRoom, { name, scenario }, (res: CreateRoomResponse) => {
      if (!res.ok) {
        setState((s) => ({ ...s, status: 'disconnected', error: res.error }));
        return;
      }
      enterRoom(res);
    });
  }, []);

  const joinRoom = useCallback((roomCode: string, name: string, characterKey: string) => {
    setState((s) => ({ ...s, status: 'connecting', error: null, resumeFailed: null }));
    const socket = ensureSocket();
    socket.emit(SOCKET_EVENTS.joinRoom, { roomCode, name, characterKey }, (res: JoinRoomResponse) => {
      if (!res.ok) {
        setState((s) => ({ ...s, status: 'disconnected', error: res.error }));
        return;
      }
      enterRoom(res);
    });
  }, []);

  const lookUpRoom = useCallback(
    (roomCode: string) =>
      new Promise<RoomLookup>((resolve) => {
        const socket = ensureSocket();
        // Never leave the join form waiting. The server sleeps between sessions, so give a cold
        // start time to answer; the form asks again if even that isn't enough.
        const timer = window.setTimeout(() => resolve({ status: 'unreachable' }), 8000);
        socket.emit(SOCKET_EVENTS.takenCharacters, { roomCode }, (res: TakenCharactersResponse) => {
          window.clearTimeout(timer);
          resolve(res.ok ? { status: 'found', taken: res.taken, scenario: res.scenario ?? null } : { status: 'notFound' });
        });
      }),
    [],
  );

  const returnToRoom = useCallback((session: TableSession) => {
    sessionRef.current = { roomCode: session.roomCode, playerId: session.playerId, token: session.token };
    // Saved at once, so a reload while still on the way carries on to the same room.
    saveSession(sessionRef.current);
    setState((s) => ({ ...s, status: 'connecting', resumeCode: session.roomCode, error: null, resumeFailed: null }));
    const socket = ensureSocket();
    // A socket still connecting asks as soon as it's through.
    if (socket.connected) resume(socket);
  }, []);

  const musicEmit = useRef<{ timer: number | null; lastSent: number; pending: MusicState | null }>({
    timer: null,
    lastSent: 0,
    pending: null,
  });

  const leaveRoom = useCallback(() => {
    if (musicEmit.current.timer !== null) window.clearTimeout(musicEmit.current.timer);
    musicEmit.current = { timer: null, lastSent: 0, pending: null };
    // Leaving on purpose: a reload mustn't pull the player back in. The seat stays in "my rooms".
    sessionRef.current = null;
    clearSession();
    socketRef.current?.disconnect();
    socketRef.current = null;
    // Keep the character selection — the player is still the same person, likely to rejoin
    // (this room or another) as the same investigator.
    setState((s) => ({ ...initialState, selectedCharacterId: s.selectedCharacterId }));
  }, []);

  const selectCharacter = useCallback((id: string | null) => {
    rememberCharacterId(id);
    setState((s) => ({ ...s, selectedCharacterId: id }));
  }, []);

  function guardedEmit<T>(event: string, payload: Record<string, unknown>, onAck?: (res: T) => void) {
    const socket = socketRef.current;
    if (!socket || !state.roomCode || !state.playerId) return;
    socket.emit(event, { ...payload, roomCode: state.roomCode, playerId: state.playerId }, onAck);
  }

  const rollSkill = useCallback<TableContextValue['rollSkill']>(
    (args) => guardedEmit<RollAck>(SOCKET_EVENTS.rollSkill, args, (res) => {
      if (!res.ok) setState((s) => ({ ...s, error: res.error }));
    }),
    [state.roomCode, state.playerId],
  );

  const rollNotation = useCallback<TableContextValue['rollNotation']>(
    (args, onEntry) => guardedEmit<RollAck>(SOCKET_EVENTS.rollNotation, args, (res) => {
      if (res.ok) onEntry?.(res.entry);
      else setState((s) => ({ ...s, error: res.error }));
    }),
    [state.roomCode, state.playerId],
  );

  const pushRoll = useCallback<TableContextValue['pushRoll']>(
    (entryId) => guardedEmit<RollAck>(SOCKET_EVENTS.rollPush, { entryId }, (res) => {
      if (!res.ok) setState((s) => ({ ...s, error: res.error }));
    }),
    [state.roomCode, state.playerId],
  );

  const spendLuck = useCallback<TableContextValue['spendLuck']>(
    (entryId, points, onSpent) => guardedEmit<RollAck>(SOCKET_EVENTS.rollLuck, { entryId, points }, (res) => {
      if (res.ok) onSpent?.();
      else setState((s) => ({ ...s, error: res.error }));
    }),
    [state.roomCode, state.playerId],
  );

  const rollSanity = useCallback<TableContextValue['rollSanity']>(
    (args) => guardedEmit<RollAck>(SOCKET_EVENTS.rollSanity, args, (res) => {
      if (!res.ok) setState((s) => ({ ...s, error: res.error }));
    }),
    [state.roomCode, state.playerId],
  );

  const requestRoll = useCallback<TableContextValue['requestRoll']>(
    (args, onSent) =>
      guardedEmit<{ ok: boolean; error?: string }>(SOCKET_EVENTS.requestRoll, args, (res) => {
        if (res.ok) onSent?.();
        else setState((s) => ({ ...s, error: res.error ?? 'Could not send the request.' }));
      }),
    [state.roomCode, state.playerId],
  );

  const setMusic = useCallback<TableContextValue['setMusic']>(
    (music) => {
      setState((s) => ({ ...s, music }));
      const emit = musicEmit.current;
      emit.pending = music;
      const send = () => {
        emit.timer = null;
        if (!emit.pending) return;
        const next = emit.pending;
        emit.pending = null;
        emit.lastSent = Date.now();
        guardedEmit<SetMusicAck>(SOCKET_EVENTS.musicSet, { music: next }, (res) => {
          if (!res.ok) setState((s) => ({ ...s, error: res.error }));
        });
      };
      const wait = MUSIC_EMIT_INTERVAL_MS - (Date.now() - emit.lastSent);
      // Leading edge sends at once; anything arriving inside the window is coalesced into one
      // trailing send carrying the latest value, so the room always ends up on the final state.
      if (wait <= 0) send();
      else if (emit.timer === null) emit.timer = window.setTimeout(send, wait);
    },
    [state.roomCode, state.playerId],
  );

  const changeHandouts = useCallback<TableContextValue['changeHandouts']>(
    (change) => {
      setState((s) => ({ ...s, handouts: applyHandoutChange(s.handouts, change) }));
      guardedEmit<SetHandoutAck>(SOCKET_EVENTS.handoutSet, { change }, (res) => {
        if (!res.ok) {
          // The server refused (say, too many up already), so the screen mustn't keep claiming it.
          const undo: HandoutChange | null =
            change.type === 'show' ? { type: 'hide', id: change.item.id } : null;
          setState((s) => ({ ...s, error: res.error, handouts: undo ? applyHandoutChange(s.handouts, undo) : s.handouts }));
        }
      });
    },
    [state.roomCode, state.playerId],
  );

  // A player keeps the Keeper's copy of their investigator current: sent on entering the room
  // (every time, reconnections included) and again, shortly after, whenever it changes here.
  const { characters } = useCharacters();
  const playing =
    state.status === 'connected' && !state.isKeeper && !state.reconnecting
      ? characters.find((c) => c.id === state.selectedCharacterId)
      : undefined;
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(
      () => guardedEmit<SetSheetAck>(SOCKET_EVENTS.sheetSet, { sheet: toSharedSheet(playing) }),
      SHEET_SEND_DELAY_MS,
    );
    return () => window.clearTimeout(timer);
    // guardedEmit reads roomCode/playerId, which only change along with `entries`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, state.entries]);

  // The Keeper's device watches the players' sheets for rules coming into play. The first sheets
  // it sees on entering a room are only a starting point: what happened before isn't news.
  const seenSheets = useRef<Record<string, SharedSheet> | null>(null);
  const tracks = useRef(new Map<string, PlayerTrack>());
  useEffect(() => {
    if (!state.isKeeper || !state.roomCode) {
      seenSheets.current = null;
      tracks.current.clear();
      return;
    }
    const before = seenSheets.current;
    seenSheets.current = state.sheets;
    if (!before) return;
    const now = Date.now();
    const found: KeeperAlert[] = [];
    for (const [playerId, after] of Object.entries(state.sheets)) {
      const prev = before[playerId];
      if (!prev || prev === after) continue;
      const result = detectAlerts(playerId, prev, after, tracks.current.get(playerId) ?? freshTrack(), now);
      tracks.current.set(playerId, result.track);
      found.push(...result.alerts);
    }
    if (found.length > 0) setState((s) => ({ ...s, alerts: [...found.reverse(), ...s.alerts].slice(0, MAX_ALERTS) }));
  }, [state.sheets, state.isKeeper, state.roomCode]);

  const dismissAlert = useCallback(
    (id: string) => setState((s) => ({ ...s, alerts: s.alerts.filter((a) => a.id !== id) })),
    [],
  );
  const clearAlerts = useCallback(() => setState((s) => ({ ...s, alerts: [] })), []);

  const dismissPrompt = useCallback(() => setState((s) => ({ ...s, prompt: null })), []);
  const clearError = useCallback(() => setState((s) => ({ ...s, error: null })), []);

  return (
    <TableContext.Provider
      value={{
        ...state,
        createRoom,
        joinRoom,
        lookUpRoom,
        returnToRoom,
        leaveRoom,
        selectCharacter,
        rollSkill,
        rollNotation,
        rollSanity,
        pushRoll,
        spendLuck,
        requestRoll,
        setMusic,
        changeHandouts,
        dismissPrompt,
        clearError,
        dismissAlert,
        clearAlerts,
      }}
    >
      {children}
    </TableContext.Provider>
  );
}

export function useTable(): TableContextValue {
  const ctx = useContext(TableContext);
  if (!ctx) throw new Error('useTable must be used within a TableProvider');
  return ctx;
}
