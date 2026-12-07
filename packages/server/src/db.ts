import { DatabaseSync } from 'node:sqlite';
import type { LedgerEntry, MusicState, Player } from 'coc7-protocol';

const DB_PATH = process.env.COC7_DB_PATH ?? 'coc7-table.sqlite';

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS rooms (
    code TEXT PRIMARY KEY,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS players (
    id TEXT PRIMARY KEY,
    room_code TEXT NOT NULL REFERENCES rooms(code),
    name TEXT NOT NULL,
    is_keeper INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS ledger (
    id TEXT PRIMARY KEY,
    room_code TEXT NOT NULL REFERENCES rooms(code),
    player_id TEXT NOT NULL,
    player_name TEXT NOT NULL,
    timestamp INTEGER NOT NULL,
    kind TEXT NOT NULL,
    label TEXT NOT NULL,
    secret INTEGER NOT NULL,
    result_json TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS ledger_room_idx ON ledger(room_code, timestamp);

  -- What it takes to bring a room back after the server has been stopped: how it stands, and who
  -- has a seat in it. (The rooms and players tables above are only history.) Separate tables, not
  -- new columns, so a database made before they existed needs no migration.
  CREATE TABLE IF NOT EXISTS room_state (
    code TEXT PRIMARY KEY REFERENCES rooms(code),
    scenario TEXT,
    music_json TEXT,
    handout_ids_json TEXT NOT NULL,
    last_active INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS seats (
    player_id TEXT PRIMARY KEY,
    room_code TEXT NOT NULL REFERENCES rooms(code),
    name TEXT NOT NULL,
    is_keeper INTEGER NOT NULL,
    character_key TEXT,
    token_hash TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS seats_room_idx ON seats(room_code);

  -- Ledger entries that push an earlier roll or spend Luck on it. UNIQUE on follows_id: a roll is
  -- followed up once, and the insert is what claims it.
  CREATE TABLE IF NOT EXISTS ledger_follow (
    entry_id TEXT PRIMARY KEY REFERENCES ledger(id),
    follows_id TEXT NOT NULL UNIQUE REFERENCES ledger(id),
    action TEXT NOT NULL
  );
`);

export interface StoredRoom {
  scenario: string | null;
  music: MusicState | null;
  /** Ids of the bundled handouts on display. Uploaded images are never written to disk. */
  handoutIds: string[];
}

export interface StoredSeat {
  player: Player;
  /** SHA-256 of the resume token: the database never holds anything that would open a seat. */
  tokenHash: string;
}

export function saveRoomState(code: string, room: StoredRoom): void {
  db.prepare(
    `INSERT INTO room_state (code, scenario, music_json, handout_ids_json, last_active) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(code) DO UPDATE SET scenario = excluded.scenario, music_json = excluded.music_json,
       handout_ids_json = excluded.handout_ids_json, last_active = excluded.last_active`,
  ).run(code, room.scenario, room.music ? JSON.stringify(room.music) : null, JSON.stringify(room.handoutIds), Date.now());
}

export function loadRoomState(code: string): StoredRoom | undefined {
  const row = db.prepare('SELECT * FROM room_state WHERE code = ?').get(code) as unknown as
    | { scenario: string | null; music_json: string | null; handout_ids_json: string }
    | undefined;
  if (!row) return undefined;
  return {
    scenario: row.scenario,
    music: row.music_json ? (JSON.parse(row.music_json) as MusicState) : null,
    handoutIds: JSON.parse(row.handout_ids_json) as string[],
  };
}

export function insertSeat(roomCode: string, seat: StoredSeat): void {
  const { player, tokenHash } = seat;
  db.prepare(
    'INSERT INTO seats (player_id, room_code, name, is_keeper, character_key, token_hash) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(player.id, roomCode, player.name, player.isKeeper ? 1 : 0, player.characterKey ?? null, tokenHash);
}

export function deleteSeat(playerId: string): void {
  db.prepare('DELETE FROM seats WHERE player_id = ?').run(playerId);
}

/** A room's seats in the order they were taken, everyone marked away. */
export function seatsFor(roomCode: string): StoredSeat[] {
  const rows = db.prepare('SELECT * FROM seats WHERE room_code = ? ORDER BY rowid ASC').all(roomCode) as unknown as {
    player_id: string;
    name: string;
    is_keeper: number;
    character_key: string | null;
    token_hash: string;
  }[];
  return rows.map((r) => ({
    player: {
      id: r.player_id,
      name: r.name,
      isKeeper: r.is_keeper === 1,
      connected: false,
      ...(r.character_key ? { characterKey: r.character_key } : {}),
    },
    tokenHash: r.token_hash,
  }));
}

/** Forgets the seats and state of rooms nobody has entered or left since `before`. Their codes and
 * ledgers stay, so a code is never handed out twice. */
export function purgeRoomsIdleSince(before: number): void {
  db.prepare('DELETE FROM seats WHERE room_code IN (SELECT code FROM room_state WHERE last_active < ?)').run(before);
  db.prepare('DELETE FROM room_state WHERE last_active < ?').run(before);
}

export function roomExists(code: string): boolean {
  return db.prepare('SELECT 1 FROM rooms WHERE code = ?').get(code) !== undefined;
}

export function createRoom(code: string): void {
  db.prepare('INSERT INTO rooms (code, created_at) VALUES (?, ?)').run(code, Date.now());
}

export function insertPlayer(player: Player & { roomCode: string }): void {
  db.prepare(
    'INSERT INTO players (id, room_code, name, is_keeper, created_at) VALUES (?, ?, ?, ?, ?)',
  ).run(player.id, player.roomCode, player.name, player.isKeeper ? 1 : 0, Date.now());
}

/** Writes the entry; one that follows up an earlier roll also claims it, and throws (writing
 * nothing) if that roll has been followed up already. */
export function insertLedgerEntry(roomCode: string, entry: LedgerEntry): void {
  db.exec('BEGIN');
  try {
    db.prepare(
      'INSERT INTO ledger (id, room_code, player_id, player_name, timestamp, kind, label, secret, result_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    ).run(
      entry.id,
      roomCode,
      entry.playerId,
      entry.playerName,
      entry.timestamp,
      entry.kind,
      entry.label,
      entry.secret ? 1 : 0,
      JSON.stringify(entry.result),
    );
    if (entry.follows) {
      db.prepare('INSERT INTO ledger_follow (entry_id, follows_id, action) VALUES (?, ?, ?)').run(
        entry.id,
        entry.follows.entryId,
        entry.follows.action,
      );
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

/** Whether an entry has already been pushed or had Luck spent on it. */
export function isFollowedUp(entryId: string): boolean {
  return db.prepare('SELECT 1 FROM ledger_follow WHERE follows_id = ?').get(entryId) !== undefined;
}

/** One entry of a room's ledger, whoever may see it. */
export function ledgerEntry(roomCode: string, entryId: string): LedgerEntry | undefined {
  const row = db
    .prepare(`${LEDGER_SELECT} WHERE l.room_code = ? AND l.id = ?`)
    .get(roomCode, entryId) as unknown as LedgerRow | undefined;
  return row && fromRow(row);
}

interface LedgerRow {
  id: string;
  player_id: string;
  player_name: string;
  timestamp: number;
  kind: LedgerEntry['kind'];
  label: string;
  secret: number;
  result_json: string;
  follows_id: string | null;
  follow_action: string | null;
}

const LEDGER_SELECT =
  'SELECT l.*, f.follows_id AS follows_id, f.action AS follow_action FROM ledger l LEFT JOIN ledger_follow f ON f.entry_id = l.id';

function fromRow(r: LedgerRow): LedgerEntry {
  return {
    id: r.id,
    playerId: r.player_id,
    playerName: r.player_name,
    timestamp: r.timestamp,
    kind: r.kind,
    label: r.label,
    secret: r.secret === 1,
    result: JSON.parse(r.result_json),
    ...(r.follows_id && (r.follow_action === 'push' || r.follow_action === 'luck')
      ? { follows: { entryId: r.follows_id, action: r.follow_action } }
      : {}),
  };
}

/** Ledger visible to `viewerPlayerId`: secret entries only show to their roller. Keepers see everything by passing null. */
export function ledgerFor(roomCode: string, viewerPlayerId: string | null): LedgerEntry[] {
  const rows = db
    .prepare(`${LEDGER_SELECT} WHERE l.room_code = ? ORDER BY l.timestamp ASC`)
    .all(roomCode) as unknown as LedgerRow[];
  return rows
    .filter((r) => r.secret === 0 || viewerPlayerId === null || r.player_id === viewerPlayerId)
    .map(fromRow);
}
