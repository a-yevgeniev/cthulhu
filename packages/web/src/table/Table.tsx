import { useEffect, useRef, useState } from 'react';
import {
  cheapestLuckSpend,
  derivedStats,
  isValidNotation,
  maxSanity,
  type Difficulty,
  type SanityRollResult,
  type SkillRollResult,
} from 'coc7-engine';
import type { LedgerEntry } from 'coc7-protocol';
import { useTable, type RoomLookup } from './TableContext';
import { useLocale } from '../i18n/LocaleContext';
import { en, uk } from '../i18n/translations';
import { useCharacters } from '../CharacterContext';
import { PREGEN_TEMPLATES, weaponDamageNotation, type CharacterWeapon, type Investigator } from '../character';
import { rollDisplay } from '../successLevel';
import Die from '../Die';
import DiceGroups from '../DiceGroups';
import CompassRose from '../CompassRose';
import EldritchMark from '../EldritchMark';
import MusicPanel from './MusicPanel';
import MyRooms from './MyRooms';
import NpcPanel from './NpcPanel';
import InvestigatorsPanel from './InvestigatorsPanel';
import KeeperAlerts from './KeeperAlerts';
import RollPicker, { CHAR_KEYS, type PickerRequest } from './RollPicker';
import ResourceTracker from '../ResourceTracker';
import Section from './Section';
import { HandoutCue, HandoutDisplay, HandoutLibrary } from './HandoutPanels';
import { SCENARIO_IDS, isScenarioId, type ScenarioId } from './scenarios';
import {
  inviteCodeFromUrl,
  inviteUrl,
  rememberScenario,
  rememberSectionOpen,
  rememberedScenario,
  rememberedSectionOpen,
} from './session';

/** What the server stores as the Keeper's name — it requires one. Nobody reads it: the room shows
 * the Keeper as `t.table.keeperBadge` in each viewer's language (see `displayName`). */
const KEEPER_NAME = 'Keeper';

/** A player's name as shown in the room; the Keeper is always just "Keeper", including rooms
 * made before the Keeper stopped giving a name. */
function displayName(p: { name: string; isKeeper: boolean } | undefined, fallback: string, t: ReturnType<typeof useLocale>['t']): string {
  return p?.isKeeper ? t.table.keeperBadge : fallback;
}
import { BRASS_BTN, FIELD, GHOST_BTN, LABEL } from './styles';

/** Enter in a text field does what the form's main button does. */
function onEnter(action: () => void) {
  return (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault();
      action();
    }
  };
}

function ConnectForm() {
  const { t } = useLocale();
  const { status, error, resumeFailed, createRoom, joinRoom, lookUpRoom, clearError, selectCharacter, selectedCharacterId } =
    useTable();
  const { characters, createPregenCharacter } = useCharacters();
  // Arriving from an invite link means the player wants to join that room, not make a new one; so
  // does having just been refused a lost seat in a room that is still there.
  const [startCode] = useState(() => (resumeFailed?.reason === 'seatLost' ? resumeFailed.roomCode : inviteCodeFromUrl()));
  const [mode, setMode] = useState<'create' | 'join'>(startCode ? 'join' : 'create');
  const [roomCode, setRoomCode] = useState(startCode ?? '');
  // The Haunting is the default scenario; '' is a free table. Remembered between visits.
  const [scenario, setScenario] = useState<ScenarioId | ''>(() => {
    const stored = rememberedScenario();
    if (stored === '') return '';
    return isScenarioId(stored) ? stored : SCENARIO_IDS[0];
  });

  const connecting = status === 'connecting';
  const formTop = useRef<HTMLDivElement>(null);

  // What the typed code leads to: the room's scenario decides which ready-made investigators are
  // offered, and the ones its table already has are greyed out before anyone taps them (the server
  // refuses a taken one regardless; this just saves the round trip). Null until there's an answer.
  const code = roomCode.trim();
  const codeEntered = code.length >= 4;
  const [answer, setAnswer] = useState<{ code: string; room: RoomLookup } | null>(null);
  useEffect(() => {
    if (mode !== 'join' || !codeEntered) return;
    let cancelled = false;
    let timer: number;
    const ask = () =>
      void lookUpRoom(code).then((room) => {
        if (cancelled) return;
        setAnswer({ code, room });
        if (room.status === 'unreachable') timer = window.setTimeout(ask, 2000);
      });
    timer = window.setTimeout(ask, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [mode, code, codeEntered, lookUpRoom]);
  // An answer for a code that has since been edited says nothing about the one on screen.
  const room = codeEntered && answer?.code === code ? answer.room : null;
  const taken = room?.status === 'found' ? room.taken : [];

  // The room's scenario's ready-made investigators that this device doesn't have yet. Until the
  // room is known, and at a free table, only the player's own are offered.
  const readyMade =
    room?.status === 'found' && isScenarioId(room.scenario)
      ? PREGEN_TEMPLATES.filter(
          (p) => p.scenarios?.includes(room.scenario as ScenarioId) && !characters.some((c) => c.pregenKey === p.key),
        )
      : [];
  const PREGEN_PREFIX = 'pregen:';
  const roomNote = !codeEntered
    ? t.table.joinEnterCode
    : room === null || room.status === 'unreachable'
      ? t.table.joinLookingUp
      : room.status === 'notFound'
        ? t.table.joinNoRoom
        : null;

  function handleSelectCharacter(value: string) {
    clearError();
    if (value.startsWith(PREGEN_PREFIX)) {
      // Taking a ready-made investigator creates it on this device (so it's on the Characters
      // tab afterwards too) and selects it.
      const template = readyMade.find((p) => PREGEN_PREFIX + p.key === value);
      if (template) selectCharacter(createPregenCharacter(template, t));
      return;
    }
    selectCharacter(value || null);
  }

  // Players always come as an investigator, whose name is the player's name — there's nothing to
  // type, and no playing as a guest. The Keeper plays no investigator and gives no name: the room
  // shows them as "Keeper" in each viewer's own language.
  const selectedCharacter = characters.find((c) => c.id === selectedCharacterId);
  const selectedKey = selectedCharacter ? (selectedCharacter.pregenKey ?? selectedCharacter.id) : null;
  const selectedTaken = selectedKey !== null && taken.includes(selectedKey);
  const characterName = selectedCharacter ? selectedCharacter.name.trim() || t.characters.unnamed : '';
  const noChoices = characters.length === 0 && readyMade.length === 0;

  const canSubmit = mode === 'create' || (roomCode.trim() !== '' && selectedKey !== null && !selectedTaken);

  function submit() {
    if (!canSubmit) return;
    if (mode === 'create') {
      rememberScenario(scenario);
      createRoom(KEEPER_NAME, scenario || undefined);
    } else if (selectedKey) {
      joinRoom(roomCode.trim(), characterName, selectedKey);
    }
  }

  // Why the button is greyed out, when the form itself doesn't already say.
  const disabledHint =
    connecting || canSubmit
      ? null
      : room?.status === 'found' && selectedKey === null
          ? t.table.hintInvestigator
          : null;

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 px-4 py-6">
      <CompassRose size={120} className="mx-auto text-brass opacity-25" />
      {resumeFailed && (
        <p role="status" className="border border-oxblood/70 px-4 py-2 text-sm text-paper">
          {resumeFailed.reason === 'gone'
            ? t.table.resumeGone(resumeFailed.roomCode)
            : t.table.resumeSeatLost(resumeFailed.roomCode)}
        </p>
      )}
      <MyRooms
        onJoinAgain={(code) => {
          clearError();
          setMode('join');
          setRoomCode(code);
          // A long list pushes the form it just filled in off a phone screen.
          formTop.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      />
      <div ref={formTop} className="flex scroll-mt-20 gap-2">
        <button
          type="button"
          onClick={() => setMode('create')}
          className={`flex-1 border py-2 text-xs uppercase tracking-wider transition-colors ${
            mode === 'create' ? 'border-brass text-brass' : 'border-ink-line text-paper-dim'
          }`}
        >
          {t.table.createRoom}
        </button>
        <button
          type="button"
          onClick={() => setMode('join')}
          className={`flex-1 border py-2 text-xs uppercase tracking-wider transition-colors ${
            mode === 'join' ? 'border-brass text-brass' : 'border-ink-line text-paper-dim'
          }`}
        >
          {t.table.joinRoom}
        </button>
      </div>

      {/* The code comes first: it decides which investigators can be offered below. */}
      {mode === 'join' && (
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>{t.table.roomCode}</span>
          <input
            type="text"
            value={roomCode}
            onChange={(e) => {
              setRoomCode(e.target.value.toUpperCase());
              clearError();
            }}
            placeholder={t.table.roomCodePlaceholder}
            onKeyDown={onEnter(submit)}
            className={`${FIELD} px-4 py-3 font-display text-2xl uppercase tracking-widest`}
          />
          {roomNote ? (
            <span role="status" className={`text-xs ${room?.status === 'notFound' ? 'text-oxblood' : 'text-paper-dim'}`}>
              {roomNote}
            </span>
          ) : (
            room?.status === 'found' &&
            isScenarioId(room.scenario) && (
              <span role="status" className="text-xs text-brass">
                {t.scenarios[room.scenario]}
              </span>
            )
          )}
        </label>
      )}

      {mode === 'join' &&
        (noChoices ? (
          // Without a known room there may be investigators still to come, so don't send the
          // player off to make one yet; the note under the room code says what's happening.
          room?.status === 'found' && <p className="text-sm text-paper-dim">{t.table.noCharacters}</p>
        ) : (
          <label className="flex flex-col gap-1.5">
            <span className={LABEL}>{t.table.playAs}</span>
            <select
              value={selectedCharacter && !selectedTaken ? selectedCharacter.id : ''}
              onChange={(e) => handleSelectCharacter(e.target.value)}
              className={`${FIELD} px-4 py-3 text-sm`}
            >
              <option value="">{t.table.chooseCharacter}</option>
              {characters.map((c) => {
                const isTaken = taken.includes(c.pregenKey ?? c.id);
                return (
                  <option key={c.id} value={c.id} disabled={isTaken}>
                    {c.name.trim() || t.characters.unnamed}
                    {isTaken ? ` — ${t.table.characterTaken}` : ''}
                  </option>
                );
              })}
              {readyMade.map((p) => {
                const isTaken = taken.includes(p.key);
                return (
                  <option key={p.key} value={PREGEN_PREFIX + p.key} disabled={isTaken}>
                    {t.pregens[p.key].name}
                    {isTaken ? ` — ${t.table.characterTaken}` : ''}
                  </option>
                );
              })}
            </select>
            {selectedTaken && <span className="text-xs text-oxblood">{t.table.characterTakenNote(characterName)}</span>}
          </label>
        ))}

      {mode === 'create' && (
        <div className="flex flex-col gap-1.5">
          <span className={LABEL}>{t.table.scenarioLabel}</span>
          {/* Stacked: scenario names are too long to share a row on a phone. */}
          <div className="flex flex-col gap-2">
            {[...SCENARIO_IDS, ''].map((id) => (
              <button
                key={id || 'free'}
                type="button"
                aria-pressed={scenario === id}
                onClick={() => setScenario(id as ScenarioId | '')}
                className={`min-h-11 border px-3 py-2 text-xs uppercase tracking-wider transition-colors ${
                  scenario === id ? 'border-brass text-brass' : 'border-ink-line text-paper-dim'
                }`}
              >
                {id ? t.scenarios[id] : t.table.scenarioNone}
              </button>
            ))}
          </div>
        </div>
      )}

      {error && <p className="text-sm text-oxblood">{error}</p>}

      <button
        type="button"
        onClick={submit}
        disabled={connecting || !canSubmit}
        className={`${BRASS_BTN} py-4 text-xs font-semibold uppercase tracking-[.28em]`}
      >
        {connecting ? t.table.connecting : mode === 'create' ? t.table.create : t.table.join}
      </button>
      {disabledHint && <p className="-mt-3 text-center text-xs text-paper-dim">{disabledHint}</p>}
    </div>
  );
}

/** Rolls the rules don't let anyone push or spend Luck on: Luck and Sanity rolls themselves. The
 * label is in the roller's language, so both are checked. */
const UNFOLLOWABLE_LABELS = new Set([en.sheet.luck, uk.sheet.luck, en.sheet.san, uk.sheet.san]);

/** Push and Spend Luck under a failed skill roll of one's own that hasn't been followed up. Luck
 * is offered only as the cheapest spend that makes the roll pass, and only for an investigator
 * who has that much; the Keeper's NPCs can push but have no Luck. */
function FollowUpActions({ entry, result }: { entry: LedgerEntry; result: SkillRollResult }) {
  const { t } = useLocale();
  const { isKeeper, selectedCharacterId, pushRoll, spendLuck } = useTable();
  const { characters, updateCharacter } = useCharacters();
  const [sent, setSent] = useState(false);
  const character = isKeeper ? undefined : characters.find((c) => c.id === selectedCharacterId);
  const luck = character && result.roll !== 100 ? cheapestLuckSpend(result, character.currentLuck) : null;
  if (sent) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => {
          setSent(true);
          pushRoll(entry.id);
        }}
        className={`min-h-11 px-3 text-[11px] uppercase tracking-wider ${GHOST_BTN}`}
      >
        {t.rollLog.push}
      </button>
      {luck && character && (
        <button
          type="button"
          onClick={() => {
            setSent(true);
            spendLuck(entry.id, luck.cost, () =>
              updateCharacter(character.id, (c) => ({ ...c, currentLuck: Math.max(0, c.currentLuck - luck.cost) })),
            );
          }}
          className={`min-h-11 px-3 text-[11px] uppercase tracking-wider ${GHOST_BTN}`}
        >
          {t.table.spendLuckToPass(luck.cost)}
        </button>
      )}
    </div>
  );
}

function EntryRow({
  entry,
  followedUp,
  t,
}: {
  entry: LedgerEntry;
  /** Already pushed or had Luck spent on it. */
  followedUp: boolean;
  t: ReturnType<typeof useLocale>['t'];
}) {
  const { players, playerId } = useTable();
  const roller = displayName(
    players.find((p) => p.id === entry.playerId),
    entry.playerName,
    t,
  );
  const time = new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  let body: React.ReactNode;
  if (entry.kind === 'notation') {
    const result = entry.result as Extract<LedgerEntry['result'], { groups: unknown }>;
    body = (
      <>
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-paper-dim">{entry.label}</span>
          <span className="font-display text-3xl tabular-nums text-paper">{result.total}</span>
        </div>
        <DiceGroups groups={result.groups} spinKey={0} />
      </>
    );
  } else {
    const skillResult = entry.kind === 'sanity' ? (entry.result as { check: import('coc7-engine').SkillRollResult }).check : (entry.result as import('coc7-engine').SkillRollResult);
    const style = rollDisplay(skillResult, t);
    body = (
      <div className="flex items-center gap-3">
        <Die value={skillResult.roll} sides={100} spinKey={0} size="sm" />
        {skillResult.level === 'fumble' && <EldritchMark size={20} className="shrink-0 text-oxblood" />}
        <div>
          <div className="text-sm text-paper">
            {entry.kind === 'sanity'
              ? t.sheet.sanityCheck
              : // A roll sent without a name gets the server's English stand-in, "skill 50";
                // show that in the viewer's language instead (older entries included).
                entry.label === `skill ${skillResult.skill}`
                ? t.table.unnamedSkillRoll(skillResult.skill)
                : entry.label}
          </div>
          <div className={`text-[10px] font-semibold uppercase tracking-wider ${style.textClass}`}>
            {style.label}
            {entry.kind === 'skill' && (
              <span className="font-normal normal-case tracking-normal text-paper-dim">
                {skillResult.pushed && t.rollLog.pushed}
                {skillResult.luckSpent > 0 && t.rollLog.luckSpent(skillResult.luckSpent)}
              </span>
            )}
          </div>
          {entry.kind === 'sanity' && (
            <div className="mt-0.5 text-xs text-paper-dim">
              {t.table.sanityOutcome(
                (entry.result as SanityRollResult).loss,
                (entry.result as SanityRollResult).sanityAfter,
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  const rolled = entry.kind === 'skill' ? (entry.result as SkillRollResult) : undefined;
  const canFollowUp =
    rolled !== undefined &&
    entry.playerId === playerId &&
    !followedUp &&
    !rolled.succeeded &&
    !rolled.pushed &&
    !UNFOLLOWABLE_LABELS.has(entry.label);

  return (
    <div className="log-row-in flex flex-col gap-2 border-b border-ink-line/60 py-3">
      <div className="flex items-center justify-between text-[11px] text-paper-dim">
        <span>{roller}</span>
        <span>
          {time}
          {entry.secret && <span className="ml-2 text-brass">{t.table.secret}</span>}
        </span>
      </div>
      {body}
      {canFollowUp && rolled && <FollowUpActions entry={entry} result={rolled} />}
    </div>
  );
}

/** The player's own investigator's health, magic, Luck and Sanity, right on the room screen where
 * they're needed mid-scene. The same counters, limits and stored numbers as the Characters sheet.
 * Luck and Sanity can be rolled from here too: a d100 against the number as it stands now (the
 * Sanity *loss* check lives on the Characters sheet). Not shown to the Keeper. */
function Vitals() {
  const { t } = useLocale();
  const { selectedCharacterId, isKeeper, rollSkill } = useTable();
  const { characters, updateCharacter } = useCharacters();
  const character = isKeeper ? undefined : characters.find((c) => c.id === selectedCharacterId);
  if (!character) return null;

  const { id } = character;
  const derived = derivedStats(character.characteristics, character.age);
  const mythos = character.skills.find((s) => s.key === 'cthulhuMythos')?.value ?? 0;
  const maxSan = maxSanity(mythos);
  const clamp = (n: number, max: number) => Math.max(0, Math.min(max, n));

  return (
    <div className="grid grid-cols-2 gap-2">
      <ResourceTracker
        label={t.sheet.hp}
        current={character.currentHp}
        max={derived.hitPoints}
        onChange={(next) => updateCharacter(id, (c) => ({ ...c, currentHp: clamp(next, derived.hitPoints) }))}
      />
      <ResourceTracker
        label={t.sheet.mp}
        current={character.currentMp}
        max={derived.magicPoints}
        onChange={(next) => updateCharacter(id, (c) => ({ ...c, currentMp: clamp(next, derived.magicPoints) }))}
      />
      <ResourceTracker
        label={t.sheet.luck}
        current={character.currentLuck}
        of={character.startingLuck || undefined}
        onChange={(next) => updateCharacter(id, (c) => ({ ...c, currentLuck: clamp(next, Infinity) }))}
        onRoll={() => rollSkill({ skill: character.currentLuck, label: t.sheet.luck })}
        rollLabel={t.sheet.roll}
      />
      <ResourceTracker
        label={t.sheet.san}
        current={character.currentSan}
        // Shown against what the investigator started with; still capped at 99 − Mythos.
        of={character.startingSan || undefined}
        onChange={(next) => updateCharacter(id, (c) => ({ ...c, currentSan: clamp(next, maxSan) }))}
        onRoll={() => rollSkill({ skill: character.currentSan, label: t.sheet.san })}
        rollLabel={t.sheet.roll}
      />
    </div>
  );
}

function RollComposer({
  picker,
  onPicker,
}: {
  picker: PickerRequest | null;
  onPicker: (request: PickerRequest | null) => void;
}) {
  const { t } = useLocale();
  const { rollSkill, rollNotation, selectedCharacterId, isKeeper } = useTable();
  const { characters } = useCharacters();
  // The Keeper plays no investigator, whatever was last chosen on this device.
  const character = isKeeper ? undefined : characters.find((c) => c.id === selectedCharacterId);
  const [tab, setTab] = useState<'skill' | 'notation'>('skill');
  const [label, setLabel] = useState('');
  const [skillValue, setSkillValue] = useState(50);
  const [difficulty, setDifficulty] = useState<Difficulty>('regular');
  const [notation, setNotation] = useState('');
  const [secret, setSecret] = useState(false);
  // An investigator rolls from the picker; a roll typed by hand (a name and a number, or dice) is
  // the odd case, so for a player it folds away and the log moves up the screen. The Keeper,
  // with no investigator, always has it.
  const [manualOpen, setManualOpen] = useState(() => rememberedSectionOpen('manual-roll', false));
  const showManual = !character || manualOpen;
  function toggleManual() {
    setManualOpen((was) => {
      rememberSectionOpen('manual-roll', !was);
      return !was;
    });
  }

  const notationOk = notation.trim() !== '' && isValidNotation(notation.trim());
  // Secret covers the roll it was ticked for and no more: left on, it would quietly hide every
  // roll after it from the table.
  const spendSecret = () => setSecret(false);

  function submit() {
    if (tab === 'skill') {
      rollSkill({ skill: skillValue, label: label.trim() || undefined, difficulty, secret });
      spendSecret();
    } else {
      if (!notationOk) return;
      rollNotation({ notation: notation.trim(), label: label.trim() || undefined, secret });
      setNotation('');
      spendSecret();
    }
  }

  function rollCharacterValue(label: string, value: number) {
    rollSkill({ skill: value, label, difficulty, secret });
    spendSecret();
    // Close so the result (which also pops up at the foot of the screen) is what's on show.
    onPicker(null);
  }

  function rollWeaponAttack(weapon: CharacterWeapon) {
    if (!character) return;
    const skill = character.skills.find((s) => s.name === weapon.skill);
    rollSkill({ skill: skill?.value ?? 0, label: `${weapon.name} (${t.sheet.attack})`, secret });
    spendSecret();
  }

  function rollWeaponDamage(weapon: CharacterWeapon) {
    if (!character) return;
    const derived = derivedStats(character.characteristics, character.age);
    try {
      rollNotation({
        notation: weaponDamageNotation(character, weapon, derived.damageBonus),
        label: `${weapon.name} (${t.sheet.damage})`,
        secret,
      });
      spendSecret();
    } catch {
      // invalid damage notation on this weapon; editable on the character sheet
    }
  }

  return (
    <div className="flex flex-col gap-2 border border-ink-line px-4 py-3">
      {/* Who the roll is for rides in the heading rather than on a line of its own. */}
      <h2 className={LABEL}>
        {t.table.composerLabel}
        {character && <span className="text-brass"> · {character.name.trim() || t.characters.unnamed}</span>}
      </h2>

      {character && (
        <div className="flex flex-col gap-2 border-b border-ink-line/60 pb-2">
          <button
            type="button"
            onClick={() => onPicker({ tab: 'characteristics', query: '' })}
            aria-haspopup="dialog"
            className={`${BRASS_BTN} flex min-h-12 items-center justify-between gap-3 px-4 py-2 text-left text-xs font-semibold uppercase tracking-widest`}
          >
            <span>{t.table.pickSkillPlaceholder}</span>
            <span aria-hidden="true">›</span>
          </button>
          {picker && (
            <RollPicker
              initial={picker}
              character={character}
              difficulty={difficulty}
              onDifficulty={setDifficulty}
              secret={secret}
              onSecret={setSecret}
              onRollValue={rollCharacterValue}
              onClose={() => onPicker(null)}
            />
          )}
          {character.weapons.length > 0 && (
            <div className="flex flex-col gap-1.5">
              {character.weapons.map((w) => (
                <div key={w.id} className="flex items-center gap-2">
                  <span className="flex-1 truncate text-sm text-paper">{w.name}</span>
                  <button
                    type="button"
                    onClick={() => rollWeaponAttack(w)}
                    className={`min-h-11 px-3 py-1 text-[11px] uppercase tracking-wider ${GHOST_BTN}`}
                  >
                    {t.sheet.attack}
                  </button>
                  <button
                    type="button"
                    onClick={() => rollWeaponDamage(w)}
                    className={`min-h-11 px-3 py-1 text-[11px] uppercase tracking-wider ${GHOST_BTN}`}
                  >
                    {t.sheet.damage}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {character && (
        <button
          type="button"
          onClick={toggleManual}
          aria-expanded={manualOpen}
          className="flex min-h-11 items-center justify-between gap-3 text-left text-[11px] uppercase tracking-wider text-paper-dim transition-colors hover:text-brass"
        >
          <span>{t.table.manualRoll}</span>
          <svg
            viewBox="0 0 12 12"
            aria-hidden="true"
            className={`h-3 w-3 shrink-0 text-brass transition-transform ${manualOpen ? 'rotate-180' : ''}`}
          >
            <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </button>
      )}

      {showManual && (
      <>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('skill')}
          className={`min-h-11 flex-1 border py-1.5 text-[11px] uppercase tracking-wider transition-colors ${
            tab === 'skill' ? 'border-brass text-brass' : 'border-ink-line text-paper-dim'
          }`}
        >
          {t.table.rollSkillTab}
        </button>
        <button
          type="button"
          onClick={() => setTab('notation')}
          className={`min-h-11 flex-1 border py-1.5 text-[11px] uppercase tracking-wider transition-colors ${
            tab === 'notation' ? 'border-brass text-brass' : 'border-ink-line text-paper-dim'
          }`}
        >
          {t.table.rollNotationTab}
        </button>
      </div>

      {tab === 'skill' ? (
        <div className="flex gap-2">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onKeyDown={onEnter(submit)}
            placeholder={t.table.composerSkillPlaceholder}
            className={`${FIELD} min-h-11 flex-1 px-3 py-2 text-sm`}
          />
          <input
            type="number"
            value={skillValue}
            onChange={(e) => setSkillValue(Number(e.target.value))}
            onKeyDown={onEnter(submit)}
            className={`${FIELD} min-h-11 w-16 px-2 py-2 text-center text-sm`}
          />
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          <input
            type="text"
            value={notation}
            onChange={(e) => setNotation(e.target.value)}
            onKeyDown={onEnter(submit)}
            placeholder={t.table.composerNotationPlaceholder}
            aria-invalid={notation.trim() !== '' && !notationOk}
            className={`${FIELD} min-h-11 px-3 py-2 text-sm`}
          />
          {notation.trim() !== '' && !notationOk && <p className="text-xs text-oxblood">{t.table.notationInvalid}</p>}
        </div>
      )}

      {tab === 'skill' && (
        <div className="flex gap-2">
          {(['regular', 'hard', 'extreme'] as Difficulty[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDifficulty(d)}
              className={`min-h-11 flex-1 border py-1.5 text-[11px] uppercase tracking-wider transition-colors ${
                difficulty === d ? 'border-brass text-brass' : 'border-ink-line text-paper-dim'
              }`}
            >
              {t.difficulty[d]}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between pt-1">
        <label className="flex min-h-11 items-center gap-2 text-[11px] uppercase tracking-wider text-paper-dim">
          <input
            type="checkbox"
            checked={secret}
            onChange={(e) => setSecret(e.target.checked)}
            className="h-5 w-5 accent-brass"
          />
          {t.table.secret}
          {secret && <span className="normal-case tracking-normal text-brass">· {t.table.secretOnce}</span>}
        </label>
        <button
          type="button"
          onClick={submit}
          disabled={tab === 'notation' && !notationOk}
          className={`${BRASS_BTN} min-h-11 px-6 py-2 text-xs font-semibold uppercase tracking-widest`}
        >
          {t.table.send}
        </button>
      </div>
      </>
      )}
    </div>
  );
}

function KeeperRequestPanel() {
  const { t } = useLocale();
  const { players, playerId, requestRoll } = useTable();
  const [targetId, setTargetId] = useState('');
  const [skillLabel, setSkillLabel] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('regular');
  const [sent, setSent] = useState<string | null>(null);

  useEffect(() => {
    if (!sent) return;
    const timer = window.setTimeout(() => setSent(null), 3500);
    return () => window.clearTimeout(timer);
  }, [sent]);

  const others = players.filter((p) => p.id !== playerId);
  if (others.length === 0) return null;

  const target = others.find((p) => p.id === targetId);
  const canSend = !!target?.connected && skillLabel.trim() !== '';

  function submit() {
    if (!target || !canSend) return;
    const asked = skillLabel.trim();
    requestRoll(
      { targetPlayerId: target.id, skillLabel: asked, difficulty: difficulty === 'regular' ? undefined : difficulty },
      () => setSent(t.table.requestSent(target.name, asked)),
    );
    setSkillLabel('');
  }

  return (
    <Section id="request" title={t.table.requestRollHeading} defaultOpen>
      <div className="flex gap-2">
        <select
          value={targetId}
          onChange={(e) => setTargetId(e.target.value)}
          aria-label={t.table.requestRollTarget}
          className={`${FIELD} min-h-11 min-w-0 max-w-[40%] px-2 py-2 text-sm`}
        >
          <option value="">{t.table.requestRollTarget}</option>
          {others.map((p) => (
            <option key={p.id} value={p.id} disabled={!p.connected}>
              {p.connected ? p.name : `${p.name} — ${t.table.playerAway}`}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={skillLabel}
          onChange={(e) => setSkillLabel(e.target.value)}
          onKeyDown={onEnter(submit)}
          placeholder={t.table.requestRollSkillPlaceholder}
          className={`${FIELD} min-h-11 min-w-0 flex-1 px-3 py-2 text-sm`}
        />
        <button
          type="button"
          onClick={submit}
          disabled={!canSend}
          className={`min-h-11 shrink-0 px-3 text-xs uppercase tracking-wider disabled:cursor-default disabled:opacity-50 ${GHOST_BTN}`}
        >
          {t.table.requestRollSend}
        </button>
      </div>
      <div className="flex gap-2">
        {(['regular', 'hard', 'extreme'] as Difficulty[]).map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={difficulty === d}
            onClick={() => setDifficulty(d)}
            className={`min-h-11 flex-1 border py-1.5 text-[11px] uppercase tracking-wider transition-colors ${
              difficulty === d ? 'border-brass text-brass' : 'border-ink-line text-paper-dim'
            }`}
          >
            {t.difficulty[d]}
          </button>
        ))}
      </div>
      {sent && (
        <p role="status" className="text-xs text-brass">
          {sent}
        </p>
      )}
    </Section>
  );
}

/** The newest rolls, right under the dice so a roll's result is where the eye already is. Older
 * ones are a tap away. */
const RECENT_ROLLS = 3;

function RecentRolls() {
  const { t } = useLocale();
  const { ledger } = useTable();
  const [all, setAll] = useState(false);

  if (ledger.length === 0) return <p className="py-2 text-center text-sm text-paper-dim">{t.table.empty}</p>;

  const shown = all ? ledger : ledger.slice(-RECENT_ROLLS);
  const followed = new Set(ledger.flatMap((e) => (e.follows ? [e.follows.entryId] : [])));
  return (
    <div className="flex flex-col" aria-live="polite">
      <div className="flex flex-col-reverse">
        {shown.map((entry) => (
          <EntryRow key={entry.id} entry={entry} followedUp={followed.has(entry.id)} t={t} />
        ))}
      </div>
      {ledger.length > RECENT_ROLLS && (
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          className="min-h-11 self-center px-3 py-2 text-[11px] uppercase tracking-wider text-paper-dim transition-colors hover:text-brass"
        >
          {all ? t.table.rollsShowFewer : t.table.rollsShowAll(ledger.length)}
        </button>
      )}
    </div>
  );
}

function InviteButton({ roomCode }: { roomCode: string }) {
  const { t } = useLocale();
  const [copied, setCopied] = useState(false);

  async function invite() {
    const url = inviteUrl(roomCode);
    // On a phone, the native share sheet (WhatsApp, Telegram, Messages…) is the fastest way to
    // get the link to the table; elsewhere, copy it.
    if (typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ url });
        return;
      } catch {
        // Cancelled, or sharing failed — fall through to copying.
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable (insecure context / denied); nothing useful left to do.
    }
  }

  return (
    <button
      type="button"
      onClick={invite}
      className={`inline-flex min-h-11 items-center text-[11px] uppercase tracking-wider transition-colors ${copied ? 'text-brass' : 'text-paper-dim hover:text-brass'}`}
    >
      {copied ? t.table.inviteCopied : t.table.inviteLink}
    </button>
  );
}

/** Keeps the device's chosen investigator in step with the seat: returning to a room where this
 * player is someone else must bring up that investigator's sheet, not the last one picked. */
function useSeatInvestigator(characterKey: string | undefined) {
  const { selectedCharacterId, selectCharacter } = useTable();
  const { characters } = useCharacters();
  useEffect(() => {
    if (!characterKey) return;
    const fits = characters.filter((c) => (c.pregenKey ?? c.id) === characterKey);
    if (fits.length > 0 && !fits.some((c) => c.id === selectedCharacterId)) selectCharacter(fits[0].id);
  }, [characterKey, characters, selectedCharacterId, selectCharacter]);
}

/** What the Keeper asked for, as a roll the player can make in one tap. The request is free text, so
 * it is matched against the investigator's skills, characteristics, Luck and Sanity by name; when
 * nothing matches, the roll picker opens on the skills with the words already searched. */
function findRollable(character: Investigator, label: string, t: ReturnType<typeof useLocale>['t']) {
  const needle = label.trim().toLowerCase();
  if (!needle) return null;
  const all = [
    ...character.skills.map((s) => ({ label: s.name, value: s.value })),
    ...CHAR_KEYS.map((k) => ({ label: t.characteristicNames[k], value: character.characteristics[k] })),
    { label: t.sheet.luck, value: character.currentLuck },
    { label: t.sheet.san, value: character.currentSan },
  ];
  const exact = all.find((x) => x.label.toLowerCase() === needle);
  if (exact) return exact;
  const partial = all.filter((x) => x.label.toLowerCase().includes(needle));
  return partial.length === 1 ? partial[0] : null;
}

function PromptBanner({ onChooseSkill }: { onChooseSkill: (query: string) => void }) {
  const { t } = useLocale();
  const { prompt, dismissPrompt, rollSkill, selectedCharacterId, isKeeper } = useTable();
  const { characters } = useCharacters();
  if (!prompt) return null;

  const character = isKeeper ? undefined : characters.find((c) => c.id === selectedCharacterId);
  const match = character ? findRollable(character, prompt.skillLabel, t) : null;
  const modifier = prompt.modifierDice ?? 0;
  const detail = [
    prompt.difficulty && prompt.difficulty !== 'regular' ? t.difficulty[prompt.difficulty] : null,
    modifier > 0 ? t.table.promptBonus(modifier) : modifier < 0 ? t.table.promptPenalty(-modifier) : null,
    match ? `${match.label} ${match.value}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  function roll() {
    if (!match || !prompt) return;
    rollSkill({ skill: match.value, label: match.label, difficulty: prompt.difficulty, modifierDice: prompt.modifierDice });
    dismissPrompt();
  }

  return (
    <div role="status" className="flex flex-col gap-3 border border-brass px-4 py-3">
      <div>
        <p className="text-sm text-brass">{t.table.promptFrom(prompt.fromKeeperName, prompt.skillLabel)}</p>
        {detail && <p className="mt-0.5 text-xs text-paper-dim">{detail}</p>}
      </div>
      <div className="flex gap-2">
        {character && (
          <button
            type="button"
            onClick={match ? roll : () => onChooseSkill(prompt.skillLabel)}
            className={`${BRASS_BTN} min-h-11 flex-1 px-3 text-xs font-semibold uppercase tracking-widest`}
          >
            {match ? t.sheet.roll : t.table.promptChoose}
          </button>
        )}
        <button type="button" onClick={dismissPrompt} className={`min-h-11 px-4 text-[11px] uppercase tracking-wider ${GHOST_BTN}`}>
          {t.table.dismiss}
        </button>
      </div>
    </div>
  );
}

/** What just happened, wherever the player happens to be scrolled: the result of their own roll
 * (the log it lands in is a screen or two below the counters and the buttons), and any refusal
 * from the server, which would otherwise go unseen. Both fade after a few seconds. */
function RollFeedback() {
  const { t } = useLocale();
  const { ledger, playerId, error, clearError, prompt, dismissPrompt } = useTable();
  const seen = useRef<string | null>(ledger.at(-1)?.id ?? null);
  const [latest, setLatest] = useState<LedgerEntry | null>(null);

  useEffect(() => {
    const last = ledger.at(-1);
    if (!last || last.id === seen.current) return;
    const before = seen.current;
    seen.current = last.id;
    const at = before === null ? -1 : ledger.findIndex((e) => e.id === before);
    // A ledger that no longer holds what was last seen was replaced wholesale (a rejoin): none of it is new.
    if (before !== null && at < 0) return;
    const mine = ledger
      .slice(at + 1)
      .reverse()
      .find((e) => e.playerId === playerId);
    if (!mine) return;
    setLatest(mine);
    // Making the roll the Keeper asked for, by any route, answers the request.
    if (prompt && prompt.skillLabel.trim().toLowerCase() === mine.label.trim().toLowerCase()) dismissPrompt();
  }, [ledger, playerId, prompt, dismissPrompt]);

  useEffect(() => {
    if (!latest) return;
    const timer = window.setTimeout(() => setLatest(null), 6000);
    return () => window.clearTimeout(timer);
  }, [latest]);

  useEffect(() => {
    if (!error) return;
    const timer = window.setTimeout(clearError, 8000);
    return () => window.clearTimeout(timer);
  }, [error, clearError]);

  if (!latest && !error) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 flex flex-col items-center gap-2 px-4">
      {error && (
        <div
          role="alert"
          className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-3 border border-oxblood bg-ink-raised px-4 py-2 text-sm text-paper shadow-lg"
        >
          <span>{error}</span>
          <button type="button" onClick={clearError} className="min-h-11 shrink-0 px-2 text-[11px] uppercase tracking-wider text-paper-dim hover:text-paper">
            {t.table.dismiss}
          </button>
        </div>
      )}
      {latest && (
        // The log below announces every roll to screen readers already; this is for eyes.
        <button
          key={latest.id}
          type="button"
          aria-hidden="true"
          tabIndex={-1}
          onClick={() => setLatest(null)}
          className="pointer-events-auto w-full max-w-md border border-brass bg-ink-raised px-4 text-left shadow-lg"
        >
          {/* No Push / Luck here: the toast is a button itself, and the log below has them. */}
          <EntryRow entry={latest} followedUp t={t} />
        </button>
      )}
    </div>
  );
}

function RoomView() {
  const { t } = useLocale();
  const { roomCode, scenario, isKeeper, playerId, players, reconnecting, leaveRoom, music } = useTable();
  useSeatInvestigator(players.find((p) => p.id === playerId)?.characterKey);
  // The roll picker opens from the roll form, and from a request for a skill the sheet doesn't list.
  const [picker, setPicker] = useState<PickerRequest | null>(null);
  const scenarioName = scenario ? t.scenarios[scenario] : undefined;
  const roomActions = (
    <>
      {roomCode && <InviteButton roomCode={roomCode} />}
      <button
        type="button"
        onClick={leaveRoom}
        className="inline-flex min-h-11 items-center text-[11px] uppercase tracking-wider text-oxblood/80 transition-colors hover:text-oxblood"
      >
        {t.table.leaveRoom}
      </button>
    </>
  );
  const rolls = (
    <>
      <RollComposer picker={picker} onPicker={setPicker} />
      <div>
        <h2 className={`mb-1 ${LABEL}`}>{t.table.recentRolls}</h2>
        <RecentRolls />
      </div>
    </>
  );

  return (
    // Two columns once the screen is wide enough: the Keeper's tools beside the table, or for a
    // player, their investigator beside the dice. On a phone it's one column in the same order.
    <div className="mx-auto flex max-w-md flex-col gap-6 px-4 py-6 lg:max-w-5xl">
      {reconnecting && (
        <p role="status" className="border border-oxblood/70 px-4 py-2 text-center text-xs uppercase tracking-wider text-oxblood">
          {t.table.reconnecting}
        </p>
      )}
      {/* The same for everyone: the code on one line, the scenario on its own below it, and the
          invite and leave buttons opposite. */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <span className={LABEL}>{t.table.roomLabel}</span>
            <span className="font-display text-xl tracking-widest text-paper">{roomCode}</span>
          </div>
          {scenarioName && <div className="mt-1 font-display text-lg leading-tight text-brass sm:text-xl">{scenarioName}</div>}
        </div>
        <div className="flex shrink-0 flex-col items-end">{roomActions}</div>
      </div>

      <HandoutCue />

      <PromptBanner onChooseSkill={(query) => setPicker({ tab: 'skills', query })} />

      <KeeperAlerts />

      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start">
        {/* On a phone this column dissolves into the page's single one, so a block in it can be
            sent to the foot of the page with `order-last` (the music) while on a wide screen it
            stays in this column. */}
        <div className="contents lg:flex lg:flex-col lg:gap-6">
          <div>
            <h2 className={`mb-2 ${LABEL}`}>{t.table.players}</h2>
            <div className="flex flex-wrap gap-2">
              {players.map((p) => (
                <span
                  key={p.id}
                  aria-current={p.id === playerId ? 'true' : undefined}
                  className={`border px-3 py-1 text-xs ${p.id === playerId ? 'border-brass/70' : 'border-ink-line'} ${
                    p.connected ? 'text-paper' : 'text-paper-dim opacity-50'
                  }`}
                >
                  {p.isKeeper ? (
                    <span className="text-[10px] uppercase text-brass">{t.table.keeperBadge}</span>
                  ) : (
                    p.name
                  )}
                </span>
              ))}
            </div>
          </div>

          <Vitals />
          {isKeeper && rolls}
          {/* A player's music bar (what's on, their own mute and volume) is a side matter: under
              the counters on a wide screen, below the dice and rolls on a phone. */}
          {!isKeeper && music && (
            <div className="order-last lg:order-none">
              <MusicPanel />
            </div>
          )}
        </div>

        <div className="flex flex-col gap-6">
          {isKeeper ? (
            <>
              <InvestigatorsPanel />
              <KeeperRequestPanel />
              <NpcPanel />
              <HandoutLibrary />
              <MusicPanel />
            </>
          ) : (
            rolls
          )}
        </div>
      </div>

      <HandoutDisplay />
      <RollFeedback />
    </div>
  );
}

/** Shown while a reload is being put back into its room, instead of flashing the join form. */
function ResumeScreen({ roomCode }: { roomCode: string }) {
  const { t } = useLocale();
  const { leaveRoom } = useTable();
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-6 px-4 py-10 text-center">
      <CompassRose size={120} className="text-brass opacity-25" />
      <p role="status" className="text-sm text-paper-dim">
        {t.table.resuming(roomCode)}
      </p>
      <button type="button" onClick={leaveRoom} className="min-h-11 px-4 text-[11px] uppercase tracking-wider text-oxblood/80 transition-colors hover:text-oxblood">
        {t.table.resumeCancel}
      </button>
    </div>
  );
}

export default function Table() {
  const { status, resumeCode } = useTable();
  if (status === 'connected') return <RoomView />;
  if (status === 'connecting' && resumeCode) return <ResumeScreen roomCode={resumeCode} />;
  return <ConnectForm />;
}
