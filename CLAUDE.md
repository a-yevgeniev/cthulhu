# Development Plan — Call of Cthulhu 7e Dice Roller

**Status:** Phases 1–2 complete. Phase 3 mostly complete (see notes). Phase 4 (shared table) is
merged and live — server on Fly.io, web app on GitHub Pages — with the Keeper tools well beyond
the first slice (see notes). Phase 5 outstanding.

---

## Phase 0 — Scope decision

The whole architecture forks on one question: **solo tool or shared table?**

- **Track A — Local roller (no backend).** Static SPA, everything in `localStorage`.
  Buildable in a weekend, deployable free on Netlify / Vercel / GitHub Pages.
- **Track B — Shared table.** Adds accounts, rooms, and real-time sync so the Keeper sees
  player rolls. Roughly 4–5× the work.

**Recommendation:** build Track A so the rules engine is complete and correct, then bolt on
Track B. The engine does not change between them.

---

## Phase 1 — Rules engine ✅ COMPLETE

Standalone TypeScript module, zero runtime dependencies, no DOM. Written and tested before
any UI work. Delivered as `coc-engine/` — 7 source modules, 6 test files, 100 passing tests,
clean under `tsc --strict`.

### Success levels for a d100 roll against skill `S`

| Result | Condition |
|---|---|
| Critical | roll = 01 |
| Extreme | roll ≤ ⌊S/5⌋ |
| Hard | roll ≤ ⌊S/2⌋ |
| Regular | roll ≤ S |
| Failure | roll > S |
| Fumble | roll = 100, or 96–100 when S < 50 |

### Implemented

| Area | Functions |
|---|---|
| Success levels | `classify`, `thresholdsFor`, `meets` |
| d100 with bonus/penalty | `rollD100`, `skillRoll` |
| Pushing | `pushRoll` |
| Luck | `luckCost`, `cheapestLuckSpend`, `spendLuck` |
| Sanity | `parseSanityLoss`, `sanityCheck`, `maxSanity`, insanity durations |
| Opposed | `opposedRoll`, `resolveOpposed` |
| Notation | `rollNotation`, `isValidNotation` |
| Investigator | `derivedStats`, `buildAndDamageBonus`, `rollDamageBonus`, `moveRate`, `majorWoundThreshold`, `improvementCheck` |
| Randomness | `cryptoRng`, `seededRng`, `sequenceRng`, `rollDie` |

### Findings worth carrying forward

**Bonus/penalty dice must compare completed totals, never tens digits.** A tens die showing
`0` beside a units die showing `0` reads as 100 — the worst result, not the best. The naive
"pick the lowest tens digit" *inverts* here: it picks 0 and returns a fumble where the correct
answer is 90. This is the single most common bug in homebrew CoC rollers. Locked in by a named
test.

**One units die, many tens dice.** The units die is shared across all candidates. Rolling a
separate units die per candidate changes the distribution.

**The 96–99 fumble band has an ordering subtlety.** It applies only to rolls that already
failed, so a skill of 96+ can never fumble in that range. Wrong check order makes high-skill
investigators fumble on rolls they should pass.

**Randomness:** `crypto.getRandomValues` with rejection sampling to eliminate modulo bias.
Not `Math.random()` — fine mathematically for a game, but players notice streaks and you want
to be able to say the source is a CSPRNG. Every function takes an injectable `Rng` so tests
are deterministic.

### Rule interpretations chosen (change in `skill.ts` / `sanity.ts` if your table differs)

- `01` crits at any skill value, including 0. `100` always fumbles.
- The 96–99 fumble band applies only below skill 50.
- Indefinite insanity keys off one fifth of *starting* Sanity lost within one session;
  temporary insanity at 5+ from a single check.
- Characteristic rolls expect the already-multiplied value — the engine does not assume ×5,
  since tables differ.
- Bonus/penalty dice stack to a maximum of 3 either way (`MAX_MODIFIER_DICE`).

### Deferred from the engine (additive, no rework needed)

Chases, combat manoeuvres and grapples, firearms malfunction and range bands, spell casting
costs, character generation and occupation skill points.

---

## Phase 2 — Interface ✅ COMPLETE

Delivered as `packages/web` (React + Vite + Tailwind, npm workspace depending on
`packages/engine`). Bottom tab bar switches between the three screens, dark theme by default.

1. **Quick roll** ✅ — large skill-value input, ±dice stepper, difficulty picker, roll button.
   Result shows the number large, the success level as a coloured band, and the thresholds
   (`Hard 30 / Extreme 12`).
2. **Dice tray** ✅ — d3 / d4 / d6 / d8 / d10 / d20 / d100 buttons plus a free-text notation
   field, live-validated via `isValidNotation`. Result shows the total and a per-die breakdown,
   dropped dice struck through for `kh`/`kl` specs.
3. **Roll log** ✅ — persistent (`localStorage`, capped at 200 entries), scrollable,
   timestamped, newest-first. Read-only: Push and Spend Luck used to sit under failed entries
   here, and were removed once they existed at the Table (see Phase 4); older entries still show
   "pushed" / "luck spent".

Design notes specific to this game: it is played in dim rooms, often one-handed on a phone.
Dark theme by default, thumb-reachable roll button, and a distinct fumble treatment (something
worse than just red). Keep animation under ~600 ms with skip-on-tap, or it becomes unbearable
by session three.

The `SkillRollResult` object already carries everything a result panel needs: the roll, the
level, the thresholds to display, and every candidate die for a "show the dice" view.

### Deferred from Phase 2

Sanity checks, opposed rolls, and investigator/derived-stat screens are not yet wired into the
UI — the engine functions exist (`sanityCheck`, `opposedRoll`, `derivedStats`, etc.) but have no
screen. Natural to pick up alongside Phase 3 once there's a character to check Sanity *for*.

---

## Phase 3 — Characters ✅ MOSTLY COMPLETE

Delivered as `packages/web/src/character.ts` + `CharacterContext`/`CharacterList`/
`CharacterSheet`, a fourth tab. One localStorage-persisted JSON record per investigator
(`Investigator` type — same shape as the plan's original sketch, plus `startingSan` /
`sanLostThisSession` for the indefinite-insanity threshold).

Shipped:
- Characteristics editable; HP/MP/Build/Damage Bonus/MOV recomputed live via `derivedStats()`.
- HP/MP/SAN/Luck trackers with +/- steppers, clamped to their maxima (SAN's max is
  `maxSanity(cthulhuMythosSkill)`). SAN and Luck are *shown* against the starting values
  (`startingSan`, `startingLuck`; "Set starting = current" sets both), not against the cap —
  the same on the room screen and the Keeper's card. Investigators saved before `startingLuck`
  existed take their current Luck as it (`withStartingLuck`).
- **Sanity Check is the one truly auto-tracked resource**: enter a loss expression (e.g.
  `1/1d6`), tap Check, and `sanityCheck()`'s result is applied straight to current SAN and the
  session-loss counter — verified moving SAN 49→48 and the counter 1→2 in one isolated click.
- Skills: tap-to-roll with an inline result badge, add/remove, checkbox for the
  used-this-session flag `improvementCheck()` will read later.
- Weapons: Attack rolls the linked skill; Damage rolls the weapon's dice composed with the
  investigator's damage bonus (`damageNotation()`, reusing `rollNotation`'s own grammar rather
  than a separate calculator).
- 7e default skill list shipped as the template for every new investigator.
- Import/export as a downloadable/uploadable JSON file.
- Every roll from the sheet (skill, attack, damage, the Sanity check itself) logs into the
  shared Roll Log from Phase 2.

**Deliberately not auto-tracked**: HP, MP, and Luck are manual +/- steppers, not wired to
rolls. Unlike SAN (which has one clear owning action — the Sanity Check button on the same
sheet), damage taken, MP spent, and Luck spent all originate from actions elsewhere (an
opponent's attack roll, a spell, a Roll Log Luck spend) that have no "which character does
this apply to" concept yet. Wiring that up needs an active-character/target concept this pass
deliberately didn't build — flag it if you want that next, rather than assuming it's covered.

Not yet done: `improvementCheck()` has no UI (no "run improvement rolls for every checked
skill" button at end of scenario).

`derivedStats()` and `improvementCheck()` from Phase 1 already cover the computed fields and
end-of-scenario development.

---

## Phase 4 — Shared table (Track B only) ✅ MERGED AND LIVE

Merged to `master` (the old `phase-4-shared-table` branch is fully contained in it). The server
is live at [coc7-server.fly.dev](https://coc7-server.fly.dev) (Fly.io, `iad`, a mounted volume
for the SQLite ledger) and the deployed web app points at it through `VITE_COC7_SERVER_URL` in
the GitHub Pages workflow. See [`packages/server/README.md`](packages/server/README.md) for
deployment details and the full list of what's stubbed vs. real.

Delivered as `packages/server` (Fastify + Socket.IO + `node:sqlite` — chosen over
`better-sqlite3` specifically because it needs no native build step, which this dev machine
couldn't satisfy: no Python/build tools for node-gyp) and `packages/protocol` (shared
Socket.IO event/payload types, zero runtime deps, mirrors the engine's own dependency-free
ethos). Client lives at `packages/web/src/table/` as a fifth "Table" tab, standalone from the
other four rather than deeply integrated into Quick Roll / Character Sheet.

- ✅ Rooms with a short, read-aloud-friendly join code (excludes 0/O/1/I); no accounts, name +
  code only, matching the plan.
- ✅ **Server-authoritative rolls**: client sends `{ skill, difficulty, modifierDice }` (or
  notation, or a Sanity spec), the server calls `coc7-engine` directly and that result is the
  one everyone sees — verified nothing round-trips a client-computed number.
- ✅ Secret rolls and Sanity checks (secret by default) broadcast only to the roller and the
  Keeper — verified live with three players: a secret roll appeared for the roller and Keeper,
  never for the third player.
- ✅ Keeper "request a roll" sends a named prompt to one connected player — verified it reaches
  only the targeted player, not the room.
- ✅ Append-only ledger in SQLite, replayed (filtered to what the joining player may see) when
  someone joins mid-session.
- 🐛 **Found and fixed a server-crashing bug during this pass**: every socket handler called
  its ack callback unconditionally, but Socket.IO omits that callback entirely when the client
  doesn't request one — `ack is not a function` is an uncaught exception in an event handler,
  which took the whole Node process down for every room, not just the offending connection.
  Fixed with a `safeAck()` wrapper on every handler plus `uncaughtException`/
  `unhandledRejection` process-level handlers as defense in depth. Reproduced with the actual
  client (Keeper's "request a roll" panel didn't pass an ack) and confirmed the fix holds under
  the same sequence.

**Added since the first slice** (all verified against a local server with several browser tabs;
the Keeper-only events validate and clamp every field server-side, and none of it trusts a
client-supplied identity):

- **Scenario rooms and invite links.** A room can be opened for a prepared scenario ("The
  Haunting", the default; "The Darkness Beneath the Hill"; or a free table). Scenarios are
  declared in `table/scenarios.ts`, and each has its own content: bundled handouts, NPCs and
  music are tagged with or listed under a scenario, and what a Keeper adds on their device
  (images, tracks) sits on that scenario's "shelf". Records saved before there were two
  scenarios are read as The Haunting's and never rewritten. A free table has no bundled
  content. The second scenario has investigators, Keeper cards and bundled music (single
  YouTube tracks grouped "Streets · / Tunnels · / Fight ·" in `scenarios.ts`, no playlist) but no
  bundled handouts — plan in
  [`docs/plan-darkness-beneath-the-hill.md`](docs/plan-darkness-beneath-the-hill.md).
  `?room=CODE` opens the Table tab on the join form; the last scenario is remembered. The Keeper gives no name and shows as "Keeper" (localised) everywhere in the room.
- **Keeper music.** The Keeper picks a track from the scenario's list (a YouTube playlist and/or
  single tracks), plays/stops and sets the volume; every client plays it through YouTube's embedded player (no audio touches the
  server, no playback position is synced). Only the Keeper sees the player; listeners get a
  hidden one and a local mute.
- **Handouts.** The Keeper shows images to the whole table, **several at once** (up to six),
  each hidden on its own. Bundled ones (the cult symbol and three floor plans for The Haunting,
  `table/handouts.ts`) travel as an id only. The Keeper can also **upload their own**: shrunk
  client-side, kept in the Keeper's IndexedDB, and sent to the room only while shown (never
  stored ahead of time on the server; JPEG/PNG/WebP only, SVG refused). Wire format is one
  step per message (`show` / `hide` / `clear`). Anyone can tap a shown handout (or Enlarge) to
  open it full screen (`table/ImageViewer.tsx`): pinch / wheel / double-tap to zoom up to 6×, drag
  to pan, +/− buttons too; it closes by itself if the Keeper hides that handout.
- **Rejoin after a reload or dropped connection** (`room:resume`). Entering a room returns a
  secret token; the client stores `{ roomCode, playerId, token }` and presents it on every
  socket connect, so a reload — or a phone waking up — puts the player back as the same
  person, with the room on screen and a "reconnecting" note meanwhile. The player id alone is
  never enough (ids are public to the room). The Keeper's replay includes players' secret
  rolls.
- **My rooms, and rooms that last.** The Table tab lists the rooms this device holds a seat in
  (`table/MyRooms.tsx`, localStorage `coc7-table-rooms`, newest first, at most eight): who the
  seat is, who is there now (`room:status`, which answers only to the seat's token), one tap to
  return as the same person, Keeper included. Leaving a room keeps the seat; × removes it. There
  is deliberately no public list of rooms. The server writes rooms to SQLite (seats with
  *hashed* tokens, scenario, music, bundled handouts) and brings one back when first asked for,
  so a room outlives the idle server stopping and a redeploy. Uploaded handout images are still
  never written to disk, and music comes back stopped. Rooms idle for 90 days are dropped.
- **Players join as an investigator — no guests.** Only one *connected* player may hold a given
  investigator, enforced on the server (`characterKey`); the join form greys out taken ones. A
  dropped holder frees the seat. The Keeper plays no investigator. Ready-made investigators are
  tagged with the scenarios they belong to, and the join form offers them only once the typed
  room code is known to be for one (`room:taken` returns the room's scenario); before that, and at
  a free table, only the player's own are listed. Those for the second scenario take their
  numbers from filled sheets, with descriptions written for this app; a sheet's named
  specialisations are `PregenTemplate.specialities`.
- **Roll picker.** A side panel (`RollPicker`) with the investigator's characteristics first,
  then skills (searchable); tapping a row rolls it. The investigator's HP, MP, Luck and SAN sit
  on the room screen itself as −/+ counters (`Vitals`, sharing `ResourceTracker` with the
  Characters sheet). There is no Sanity-check UI at the table any more — the Characters sheet
  still has one — though the server's `roll:sanity` and the ledger's rendering of it remain.
- **Push and Spend Luck at the table** (`roll:push`, `roll:luck`). Under one's own failed skill
  roll: Push, and for an investigator "Spend N Luck", N being the cheapest spend that makes it
  pass (`cheapestLuckSpend`) and only if the sheet has it. The server does both with the engine,
  only on the asker's own failed, unpushed skill roll, and checks the Luck against the sheet the
  device last sent; the device then takes the Luck off its investigator. The result is a new
  ledger entry with `follows: { entryId, action }`; table `ledger_follow` (UNIQUE `follows_id`)
  makes each roll followable once, and the replay carries it. Not offered on Luck or SAN rolls
  (by label). The Keeper can push NPC rolls but has no Luck. This is the only place to push or
  spend Luck; the Roll Log no longer offers either.
- **Keeper NPCs.** `table/npcs.ts` holds a scenario's non-player characters (numbers only; names
  and cues live in `Translations.npcs`). The Keeper gets a collapsible stat card per NPC with
  tap-to-roll characteristics, skills, attacks, damage and armour (rolled or fixed), plus
  HP/MP/armour counters kept on the Keeper's device per room. A breed rather than a person
  (`Npc.pack`: the ghast and the degenerates) gets a card per creature in the fight — "Ghast 1",
  "Ghast 2", each with its own counters and its number in the log — added with one button and
  removed with two taps; numbers aren't reused within a room. The first keeps the key a lone card
  had, so a fight under way carries on. Walter Corbitt ships for The Haunting, transcribed from the
  Ukrainian Quick-Start; Josh Winscott, the degenerates, the ghast and S'sya-H'riss ship for the
  second scenario. Numbers only; cues are paraphrased rather than copied. S'sya-H'riss has the
  printed 20 HP although CON and SIZ give 11. A card can write a spell out (`Npc.spells`, text in
  `spellDetails`) with its cost and a Cast button that takes the MP and rolls the caster's side of
  an opposed roll (a dice cost such as 1d6 is rolled in the room log first; a caster-chosen cost gets
  a −/+ picker and shows the damage it buys) — Mind Blast, Cloud
  Memory, Dominate and Shrivelling for S'sya-H'riss; his other spells are only named.
- **Keeper's own music.** Beyond the playlist, the Keeper can paste a YouTube link
  (`parseYouTubeId`) to add a track; oEmbed checks it's playable and names it, and it's kept in
  the Keeper's localStorage. The room still only ever receives a video id.
- **Keeper page layout.** Handouts, music and "request a roll" are collapsible sections (open
  state remembered; music keeps playing while folded), and the newest rolls sit directly under
  the dice. On a wide screen (`lg`) the room has two columns for everyone: the Keeper's tools
  beside the table, or a player's investigator counters beside the dice and newest rolls. The room
  header is the same for both (code, the scenario's name on its own line, invite and leave). A
  player rolls mainly from the skill picker; the roll typed by hand (name and number, or dice)
  folds away under it (remembered), and a player's music bar sits under the counters on a wide
  screen and at the foot of the page on a phone (`order-last` in a `contents` column).
- **Keeper sees the investigators.** Each player's device sends its investigator's numbers
  (`sheet:set`, `toSharedSheet()` in `character.ts`) on entering and ~0.4 s after each change; the
  server passes them to the Keeper only and keeps them in memory, never on disk. The Keeper gets
  a folding card per player at the top of their column (`table/InvestigatorsPanel.tsx`): HP/MP/SAN
  against their maxima, Luck, SAN lost this session against the indefinite-insanity line,
  characteristics, Build/DB/MOV, weapons with damage, and every skill. Read-only. Skill names come
  in the player's own wording (their language, their specialisations).
- **Keeper alerts when a rule comes into play.** The Keeper's device compares each new sheet with
  the last (`table/alertRules.ts`, run from `TableContext`) and flags: 5+ SAN lost at once
  (temporary insanity → INT roll), SAN lost this session reaching ⅕ of the session's starting SAN
  (indefinite), SAN 0 (permanent), half max HP or more in one hit (major wound → CON roll), 0 HP
  (unconscious, or dying after a major wound). Players mark losses tap by tap, so drops within
  5 s of each other count as one loss. Shown as a dismissable list at the top of the room plus an
  8 s toast (`table/KeeperAlerts.tsx`); kept on the Keeper's device only, gone on reload. Sheets
  seen on entering a room are the baseline, never alerts. No server involvement.

**Deferred**: a seat can't be moved to another device or recovered after browser data is cleared
(no accounts) — for a Keeper that means opening a new room; the Keeper role isn't transferable;
and HP/MP still aren't tied to rolls (see Phase 3); Luck is, at the table, through Spend Luck.

**Deploy order matters when the protocol changes**: deploy the server first (`fly deploy -a
coc7-server --yes` from the repo root), then push `master` for the web app — a new client talking
to an old server breaks. Deploying the server restarts it; open rooms come back and clients
reconnect by themselves, minus any uploaded handouts on display and with the music stopped.

Stack used: Node + Fastify, SQLite via `node:sqlite` (no native deps), deployed on Fly.io.

### Deployment

Server first deployed 2026-08-28, most recently redeployed 2026-12-07: Fly.io app `coc7-server`, `iad` region, 1GB volume mounted at
`/data`, `auto_stop_machines` on (stops when idle, so it isn't running — or billing — between
sessions; expect a few seconds' cold start on the first connection after a quiet spell). Config
is [`/fly.toml`](fly.toml) at the repo root (build context has to be the repo root so npm
workspaces can see `packages/engine`/`packages/protocol`, not `packages/server` alone).
`COC7_CORS_ORIGIN` is locked to `https://a-yevgeniev.github.io`, the deployed web app's origin
— verified this actually blocks other origins (tried connecting from the local dev server and
got a real CORS rejection, not a silent pass). Verified against the live instance: room
create/join, a public roll broadcasting over an actual WebSocket connection, and that the
ledger persists across a redeploy (a fresh player joining the same running room correctly saw
prior rolls). At that time rooms themselves didn't survive a redeploy; see "My rooms" above.

---

## Phase 5 — Polish

Keyboard shortcuts, PWA manifest for offline use, sound toggle, session export to Markdown for
the Keeper's notes, accessibility pass (results announced to screen readers, never conveyed by
colour alone).

✅ **Quick rules for new players**: a "Rules" button in the header opens them in a side panel over
any screen (a sixth tab would crowd the bottom bar, and at the Table a tab switch loses your
place). Text is in `src/rules.ts`, EN and an adapted UK version, written for this app and matching
the engine's house rules; the success-level table uses the same colours as the result bands.

✅ **Quick Roll pass** (first steps of the accessibility item): the big Bodoni numbers use the
`.numeral` class (optical size 24, the result in bold), because the font's display cut loses its
hairlines on the dark ground; the threshold track puts each number under its own boundary on the
0–100 bar, with a colour key below, and drops a lower number that would collide; steppers and
difficulty buttons are 44 px with `aria-pressed`; the result is announced through an `aria-live`
line once it lands; the skill field shows a focus outline for the keyboard. Before the first roll
the result area shows faint dice and "Set the skill, then roll"; it keeps the same rows before and
after a roll (the candidates line is always reserved), so the Roll button never moves. On a wide
screen the header's contents keep to `max-w-5xl` (the Table's width) on every tab and the tab bar's
buttons to `max-w-2xl`, centred. The header names the app under the screen's title ("Call of
Cthulhu", in Ukrainian "Поклик Ктулху"). The dice stepper reads "Bonus / penalty dice: None".
Labels stay in the small tracked-out capitals used across the app (a sentence-case pass was
tried and reverted). The skill field is a numeric text field: digits only, capped at 100,
empty while retyping and 0 once left empty.

---

## Stack

React + TypeScript + Vite + Tailwind. TypeScript earns its keep here — success levels, dice
specs, and roll results are exactly the kind of thing discriminated unions catch bugs in.

---

## Legal note

Chaosium's Miskatonic Repository / community content licences permit publishing CoC-derived
tools, but the trademarks and specific rules text are not yours to reproduce wholesale.
Safest posture: implement the mechanics, do not ship rulebook wording, do not use Chaosium
logos, and check their current community content terms before attaching a name and a domain.

---

## Timeline

| Phase | Estimate | Status |
|---|---|---|
| 1 — Rules engine | ~2 days | Done |
| 2 — Interface | ~3 days | Done |
| 3 — Characters | ~3 days | Mostly done |
| 4 — Shared table | 2–3 weeks | Done and live (see Deferred) |
| 5 — Polish | ~2 days | |
