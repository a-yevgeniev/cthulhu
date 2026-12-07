import { derivedStats, majorWoundThreshold } from 'coc7-engine';
import type { SharedSheet } from 'coc7-protocol';

/**
 * Rules the Keeper should act on, spotted from the players' sheets as they change. Nothing here
 * decides anything — it points the Keeper at a rule that has just come into play (and the roll it
 * calls for); the Keeper runs it.
 *
 * A player marks losses on their own counters, often one tap at a time, so a "single" loss is
 * every drop that follows the last within BURST_MS: five taps of −1 SAN are one 5-point loss.
 */
export type KeeperAlertKind = 'tempInsanity' | 'indefiniteInsanity' | 'permanentInsanity' | 'majorWound' | 'unconscious' | 'dying';

export interface KeeperAlert {
  id: string;
  kind: KeeperAlertKind;
  playerId: string;
  /** The investigator's name when it happened. */
  name: string;
  at: number;
  /** Points lost in the one go (SAN or HP). */
  lost?: number;
  /** Max HP for a major wound; the session's starting SAN for indefinite insanity. */
  of?: number;
  /** The loss that sets off indefinite insanity (a fifth of the starting SAN). */
  threshold?: number;
}

export const BURST_MS = 5000;
/** Losing this much SAN in one go calls for the INT roll that decides temporary insanity. */
const TEMP_INSANITY_LOSS = 5;

interface Burst {
  total: number;
  lastAt: number;
  /** Already reported for this burst, so it isn't reported again with every further tap. */
  reported: boolean;
}

/** What the detector remembers about one player between sheet updates. */
export interface PlayerTrack {
  san: Burst;
  hp: Burst;
  /** Took a major wound and hasn't been healed back above zero since: reaching 0 HP is dying. */
  majorWound: boolean;
}

export const freshTrack = (): PlayerTrack => ({
  san: { total: 0, lastAt: 0, reported: false },
  hp: { total: 0, lastAt: 0, reported: false },
  majorWound: false,
});

/** Adds a change (positive = loss) to a running burst, starting a new burst after a pause. */
function addToBurst(burst: Burst, loss: number, now: number): Burst {
  if (loss === 0) return burst;
  if (now - burst.lastAt > BURST_MS) return { total: Math.max(0, loss), lastAt: now, reported: false };
  // A + inside the burst is the player correcting a mis-tap: it takes back part of the loss.
  return { total: Math.max(0, burst.total + loss), lastAt: now, reported: burst.reported };
}

/** SAN lost this session: what the Sanity check counted, or the drop from the session's start if
 * the player marked it on the counter instead. */
const sanLostThisSession = (s: SharedSheet) => Math.max(s.sanLostThisSession, s.startingSan - s.currentSan);

/** Compares one player's sheet before and after a change. Returns the alerts it sets off and the
 * player's updated track. */
export function detectAlerts(
  playerId: string,
  before: SharedSheet,
  after: SharedSheet,
  track: PlayerTrack,
  now: number,
): { alerts: KeeperAlert[]; track: PlayerTrack } {
  const alerts: KeeperAlert[] = [];
  const alert = (kind: KeeperAlertKind, extra: Partial<KeeperAlert> = {}) =>
    alerts.push({ id: `${playerId}-${kind}-${now}`, kind, playerId, name: after.name, at: now, ...extra });

  // Sanity.
  const san = { ...addToBurst(track.san, before.currentSan - after.currentSan, now) };
  if (!san.reported && san.total >= TEMP_INSANITY_LOSS) {
    san.reported = true;
    alert('tempInsanity', { lost: san.total });
  }
  const threshold = Math.floor(after.startingSan / 5);
  if (threshold > 0 && sanLostThisSession(before) < threshold && sanLostThisSession(after) >= threshold) {
    alert('indefiniteInsanity', { lost: sanLostThisSession(after), of: after.startingSan, threshold });
  }
  if (before.currentSan > 0 && after.currentSan <= 0) alert('permanentInsanity');

  // Hit points.
  const maxHp = derivedStats(after.characteristics, after.age).hitPoints;
  const hp = { ...addToBurst(track.hp, before.currentHp - after.currentHp, now) };
  let majorWound = track.majorWound;
  const wound = majorWoundThreshold(maxHp);
  if (!hp.reported && wound > 0 && hp.total >= wound) {
    hp.reported = true;
    majorWound = true;
    alert('majorWound', { lost: hp.total, of: maxHp });
  }
  if (before.currentHp > 0 && after.currentHp <= 0) alert(majorWound ? 'dying' : 'unconscious');
  // Back on full hit points: the wound has been dealt with (the Keeper would have said so).
  if (after.currentHp >= maxHp) majorWound = false;

  return { alerts, track: { san, hp, majorWound } };
}
