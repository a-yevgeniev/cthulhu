# Plan — a second scenario: "The Darkness Beneath the Hill" / «Темрява під пагорбом»

## Goal

A Keeper can open a room for either scenario. Each scenario has its own music and handouts.
Everything added so far belongs to **The Haunting** only.

The new scenario is the first one in Chaosium's *Doors to Darkness*, a paid book.

## Where things stand

| Content | Today | Needed |
|---|---|---|
| Scenario list | `haunting` only, declared in `table/handouts.ts` | Two scenarios, declared in one place |
| Bundled handouts | Tagged by scenario, but a free table shows all of them | Haunting rooms only |
| Keeper-uploaded images | One shelf for every room (IndexedDB) | One shelf per scenario |
| Playlist and built-in tracks | Global constants in `table/youtube.ts` | Per scenario |
| Keeper's own tracks | One list for every room (`coc7-music-tracks`) | One list per scenario |
| Per-track volume | Keyed by video id | No change |
| NPCs (Corbitt) | Already tagged `haunting` | No change |
| Ready-made investigators | Tagged, but the join form offers every scenario's | Offer only the room's scenario |

## Decisions (defaults I'd take unless you say otherwise)

1. **Free table shows no scenario content.** It has its own shelf and track list, both empty
   at first. This changes today's behaviour, where a free table shows every handout.
2. **Existing uploads and own tracks move to The Haunting.** Nothing is deleted.
3. **Nothing from the paid book goes into the repo.** The repo feeds a public site. Maps, art
   and handouts from the book go in through "Add image", so they stay on the Keeper's device.
   Only public-domain or openly licensed material gets bundled.
4. **Scenario id:** `darkness-hill` (passes the server's id check as it stands).

## Design

- **New `table/scenarios.ts`:** `SCENARIO_IDS`, `ScenarioId`, `isScenarioId`, and per scenario
  `music: { playlistId: string | null; tracks: MusicTrack[] }`. `handouts.ts` and `npcs.ts`
  import the type from here and keep their `scenario` tags.
- **Handouts:** `handoutsFor(null)` returns nothing. `findHandout` stays as it is.
- **Uploads:** records in `handoutUploads.ts` gain `scenario`. A record without it reads as
  `haunting`. The free table uses `''`. The 24-image limit applies per shelf.
- **Music:**
  - The Keeper's player takes its playlist id from the room's scenario.
  - With no playlist: no polling, no "couldn't load the playlist" error, no playlist link,
    and a short hint to paste a YouTube link when the list is empty.
  - Own tracks are stored per scenario. The current key is read as The Haunting's list.
- **Create form:** three choices with long Ukrainian names will not fit one row at 375 px, so
  stack them.
- **Join form:** `room:taken` also returns the room's `scenario`, and ready-made investigators
  are filtered by it. Until the room code is entered, offer only the player's own characters.
- **Text:** scenario name in both locales, plus the new empty-state hint.

## Steps

### 1. Isolate scenario content (no visible change in a Haunting room) — done
- Add `scenarios.ts`; move the playlist and built-in tracks into the Haunting entry.
- Scope uploads and own tracks by scenario, including the migration.
- Change the free table's behaviour.
- Files: `scenarios.ts` (new), `handouts.ts`, `handoutUploads.ts`, `HandoutPanels.tsx`,
  `youtube.ts`, `MusicPanel.tsx`, `npcs.ts`, `Table.tsx`.

**Done when:** a Haunting room shows the same handouts, tracks, earlier uploads and own tracks
as before, and a free table shows none of them.

### 2. Add the new scenario — done
- Register `darkness-hill` with no bundled content; add names; stack the create form.

**Done when:** a new-scenario room has an empty shelf and track list, no Corbitt card, and
anything added there does not appear in a Haunting room (and the reverse).

### 3. Join form per scenario (server change) — done
- Add `scenario` to the `room:taken` reply (`protocol`, `server`), filter the investigators.

**Done when:** joining either room offers only that scenario's ready-made investigators, and
taken ones are still greyed out.

### 4. Content (as you supply it) — investigators and NPC cards done; music and handouts open
- **Music:** a YouTube playlist or single links.
- **Investigators:** which existing ones also play this scenario, or new sheets (filled PDFs
  work, as before).
- **Keeper NPC cards:** the stat block pages from your copy. Numbers only, notes reworded.
- **Handouts:** upload them in the room, or send openly licensed images to bundle.

### 5. Verify and ship
- `npm run typecheck`, `npm test`, production build.
- Two browser tabs (Keeper and player) at 375 px, once per scenario.
- Migration check: seed an old-style upload and track, reload, confirm both appear under
  The Haunting only.
- Update `CLAUDE.md` and `packages/server/README.md`.
- Deploy the server first, then push `master`. The restart closes open rooms.

Steps 1–2 can ship alone as a web-only release.

## Risks

- **Losing a Keeper's uploads or tracks in the migration.** Keep it read-compatible: never
  rewrite or delete old data just to move it.
- **Licensing.** Chaosium publishes a free *Doors to Darkness* handouts and pre-gens pack.
  Free to download is not the same as free to republish, so treat it as upload material.
- **Devices are separate.** Uploads and own tracks stay on one Keeper device, as today.

## Still needed

1. Music for the new scenario.
2. Handouts, added in the room with "Add image".
