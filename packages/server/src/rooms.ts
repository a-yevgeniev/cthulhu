import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import type { HandoutState, MusicState, Player, SharedSheet } from 'coc7-protocol';
import {
  createRoom,
  deleteSeat,
  insertSeat,
  loadRoomState,
  purgeRoomsIdleSince,
  roomExists,
  saveRoomState,
  seatsFor,
} from './db.js';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I — easy to read aloud

function generateCode(length = 5): string {
  const bytes = randomBytes(length);
  let code = '';
  for (let i = 0; i < length; i++) code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return code;
}

/** A room as the running server holds it: who is connected, and how the table stands. Everything
 * here but the connections is also kept in SQLite, so a room outlives the server being stopped
 * (which happens whenever it sits idle) and is brought back the first time someone asks for it. */
interface LiveRoom {
  code: string;
  players: Map<string, Player>;
  /** playerId -> socket id, for targeted keeper->player prompts. */
  sockets: Map<string, string>;
  /** playerId -> hash of the secret handed to that player when they entered, which is what lets
   * them `room:resume`. Ids are visible to the whole room; tokens never are. */
  tokenHashes: Map<string, string>;
  /** What the Keeper has playing, replayed to anyone who joins. */
  music: MusicState | null;
  /** Which prepared scenario the room was opened for, if any (e.g. "haunting"). */
  scenario: string | null;
  /** The handout images the Keeper is currently showing the table. */
  handout: HandoutState;
  /** playerId -> that player's investigator, for the Keeper's eyes only. Memory only: never
   * written to disk, and each player's client sends it again when it (re)enters the room. */
  sheets: Map<string, SharedSheet>;
}

const liveRooms = new Map<string, LiveRoom>();

/** A room nobody has entered or left for this long is let go when the server next starts. Long
 * enough for a campaign that skips a couple of months. */
const ROOM_IDLE_LIMIT_MS = 90 * 24 * 60 * 60 * 1000;
purgeRoomsIdleSince(Date.now() - ROOM_IDLE_LIMIT_MS);

export function makeRoomCode(): string {
  let code = generateCode();
  while (roomExists(code) || liveRooms.has(code)) code = generateCode();
  return code;
}

export function makePlayerId(): string {
  return randomUUID();
}

export function openRoom(code: string, scenario: string | null = null): LiveRoom {
  createRoom(code);
  const room: LiveRoom = {
    code,
    players: new Map(),
    sockets: new Map(),
    tokenHashes: new Map(),
    music: null,
    scenario,
    handout: { shown: [] },
    sheets: new Map(),
  };
  liveRooms.set(code, room);
  persistRoom(room);
  return room;
}

export function getRoom(code: string): LiveRoom | undefined {
  return liveRooms.get(code) ?? restoreRoom(code);
}

/** Brings back a room the server has stopped since: seats and table as they were, nobody
 * connected yet. Music comes back stopped, so a room reopened days later doesn't start playing by
 * itself. Uploaded handouts were never written down, so only bundled ones are still up. */
function restoreRoom(code: string): LiveRoom | undefined {
  const stored = loadRoomState(code);
  if (!stored) return undefined;
  const seats = seatsFor(code);
  const room: LiveRoom = {
    code,
    players: new Map(seats.map((s) => [s.player.id, s.player])),
    sockets: new Map(),
    tokenHashes: new Map(seats.map((s) => [s.player.id, s.tokenHash])),
    music: stored.music && { ...stored.music, playing: false },
    scenario: stored.scenario,
    handout: { shown: stored.handoutIds.map((id) => ({ id, upload: null })) },
    sheets: new Map(),
  };
  liveRooms.set(code, room);
  return room;
}

/** Writes down how the room stands; also what marks it as recently used. */
export function persistRoom(room: LiveRoom): void {
  saveRoomState(room.code, {
    scenario: room.scenario,
    music: room.music,
    handoutIds: room.handout.shown.filter((h) => h.upload === null).map((h) => h.id),
  });
}

export function addPlayer(room: LiveRoom, player: Player, socketId: string): void {
  room.players.set(player.id, player);
  room.sockets.set(player.id, socketId);
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('base64url');

/** Gives a newly entered player their resume token, and with it a seat that lasts. */
export function issueToken(room: LiveRoom, player: Player): string {
  const token = randomBytes(24).toString('base64url');
  const tokenHash = hashToken(token);
  room.tokenHashes.set(player.id, tokenHash);
  insertSeat(room.code, { player, tokenHash });
  persistRoom(room);
  return token;
}

export function tokenMatches(room: LiveRoom, playerId: string, token: unknown): boolean {
  const expected = room.tokenHashes.get(playerId);
  if (!expected || typeof token !== 'string') return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(hashToken(token));
  return a.length === b.length && timingSafeEqual(a, b);
}

/** A known player is back on a new socket. */
export function reconnectPlayer(room: LiveRoom, playerId: string, socketId: string): void {
  const player = room.players.get(playerId);
  if (player) room.players.set(playerId, { ...player, connected: true });
  room.sockets.set(playerId, socketId);
}

export function removePlayerSocket(room: LiveRoom, playerId: string): void {
  const player = room.players.get(playerId);
  if (player) room.players.set(playerId, { ...player, connected: false });
  room.sockets.delete(playerId);
}

/** The connected player currently at the table as this investigator, if any. A holder who has
 * dropped off doesn't keep the investigator: someone else (often the same person on another
 * device) can take it, and `dropPlayer` clears the stale entry. */
export function connectedHolder(room: LiveRoom, characterKey: string): Player | undefined {
  return Array.from(room.players.values()).find((p) => p.connected && p.characterKey === characterKey);
}

export function takenCharacterKeys(room: LiveRoom): string[] {
  return Array.from(room.players.values()).flatMap((p) => (p.connected && p.characterKey ? [p.characterKey] : []));
}

/** Removes a player (a stale, disconnected holder of an investigator someone else is now taking). */
export function dropPlayer(room: LiveRoom, playerId: string): void {
  room.players.delete(playerId);
  room.sockets.delete(playerId);
  room.tokenHashes.delete(playerId);
  room.sheets.delete(playerId);
  deleteSeat(playerId);
}

export function playersList(room: LiveRoom): Player[] {
  return Array.from(room.players.values());
}

export function keeperOf(room: LiveRoom): Player | undefined {
  return Array.from(room.players.values()).find((p) => p.isKeeper);
}

/** The players' sheets, for a Keeper entering the room. */
export function sheetsOf(room: LiveRoom): Record<string, SharedSheet> {
  return Object.fromEntries(room.sheets);
}

export type { LiveRoom };
