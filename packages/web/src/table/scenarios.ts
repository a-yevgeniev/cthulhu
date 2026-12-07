/**
 * The prepared scenarios a room can be opened for, and what is each one's own. The id is what the
 * server stores on the room; the display name lives in `Translations.scenarios`.
 *
 * Handouts (handouts.ts) and NPCs (npcs.ts) are tagged with a scenario id; music is listed here.
 * Things a Keeper adds on their own device (images, tracks) go on the "shelf" of the room's
 * scenario — see `shelfOf`.
 */
import type { MusicTrack } from './youtube';

export const SCENARIO_IDS = ['haunting', 'darkness-hill'] as const;
export type ScenarioId = (typeof SCENARIO_IDS)[number];

export function isScenarioId(value: unknown): value is ScenarioId {
  return typeof value === 'string' && (SCENARIO_IDS as readonly string[]).includes(value);
}

export interface ScenarioMusic {
  /** A public YouTube playlist the Keeper's list is read from, if the scenario has one. */
  playlistId: string | null;
  /** Tracks every Keeper gets alongside the playlist's. A playlist is someone else's on YouTube,
   * so a track worth keeping goes here. */
  tracks: MusicTrack[];
}

const NO_MUSIC: ScenarioMusic = { playlistId: null, tracks: [] };

const MUSIC: Record<ScenarioId, ScenarioMusic> = {
  haunting: {
    // Call of Cthulhu ambience by Forsaken Tunes.
    playlistId: 'PLeZv1JEy2s8dmJguTQZRWmnY5-azK70EB',
    tracks: [
      { id: 'JLcvz9C-AR0', title: '1920s Jazz Music' },
      { id: 'n8Na1oEh0-I', title: 'The Haunting (Graham Plowman)' },
    ],
  },
  // No playlist: picked one by one from several channels, grouped by when to play them (the
  // prefix is for the Keeper's eye). Every id checked embeddable through oEmbed on 2026-12-07.
  'darkness-hill': {
    playlistId: null,
    tracks: [
      // Investigating the town: 1920s jazz and unease (Hall or Nothing Productions).
      { id: 'WF8iZWrOmb0', title: 'Streets · 1920s Jazz I' },
      { id: 'bf9BniqU0uA', title: 'Streets · 1920s Jazz II' },
      { id: 'tE6fOsAc9FM', title: 'Streets · Storm From Beyond' },
      // Below the hill.
      { id: 'dl-B9gn9RuU', title: 'Tunnels · Deep Cave Ambience' },
      { id: '2ezLmfcmkZQ', title: 'Tunnels · Tsathoggua (Cryo Chamber)' },
      { id: 'n59DePXUxwQ', title: 'Tunnels · Lovecraftian Horror Ambient' },
      { id: 'jkX5mtV3IjE', title: 'Tunnels · Underdark & Caves' },
      // Encounters; the last one is for the final confrontation.
      { id: 'qiW7YChrong', title: 'Fight · Attack of the Fishmen' },
      { id: 'Lxhvesbwz3E', title: 'Fight · Combat in the Ruins' },
      { id: 'SVHwaYU1W5Q', title: 'Fight · Battle in the Warrens' },
      { id: 'g05zLhZUXmo', title: 'Fight · Call of Cthulhu RPG Music' },
      { id: 'ZUHBcU6v-hk', title: 'Fight · Dark Orchestral Battle' },
    ],
  },
};

/** A free table (or a scenario this build doesn't know) has no music of its own. */
export function musicFor(scenario: string | null): ScenarioMusic {
  return isScenarioId(scenario) ? MUSIC[scenario] : NO_MUSIC;
}

/** What was saved on a device before there was more than one scenario belongs to this one. */
export const ORIGINAL_SCENARIO: ScenarioId = 'haunting';

/** Which shelf a room's device-local content lives on: its scenario's id, or '' for a free table. */
export function shelfOf(scenario: string | null): string {
  return isScenarioId(scenario) ? scenario : '';
}
