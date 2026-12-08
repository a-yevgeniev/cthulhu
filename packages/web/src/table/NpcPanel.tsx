import { useEffect, useState } from 'react';
import type { Characteristics, DiceRollResult } from 'coc7-engine';
import { useLocale } from '../i18n/LocaleContext';
import ResourceTracker from '../ResourceTracker';
import { useTable } from './TableContext';
import { damageNotation } from '../character';
import { npcsFor, type Npc } from './npcs';
import { ValueRow } from './RollPicker';
import Section from './Section';
import { GHOST_BTN, LABEL } from './styles';

// Same order as the stat block in the scenario: two rows of four.
const CHAR_ORDER: (keyof Characteristics)[] = ['STR', 'CON', 'SIZ', 'INT', 'POW', 'DEX', 'APP', 'EDU'];

/** What the Keeper has worn down on a character so far. Armour has no printed maximum: it is
 * whatever was rolled, and each point soaks one damage. */
interface NpcVitals {
  hp: number;
  mp: number;
  armor: number;
}

const fresh = (npc: Npc): NpcVitals => ({ hp: npc.hp, mp: npc.mp, armor: npc.fixedArmor ?? 0 });

const hasArmor = (npc: Npc) => npc.armor !== undefined || npc.fixedArmor !== undefined;

/** A damage bonus as the stat block writes it: signed, or a plain 0. */
const signed = (bonus: string) => (bonus === '0' || bonus.startsWith('-') ? bonus : `+${bonus}`);

/** The character's current health, magic and armour, kept on the Keeper's device per room so a
 * reload mid-fight doesn't heal him, and a new room starts him fresh. The players never see it. */
const vitalsKey = (npc: Npc, roomCode: string | null, n: number) =>
  // The first of a pack keeps the key a lone card had, so a fight under way carries on.
  `coc7-npc-${roomCode ?? 'none'}-${npc.id}${n === 1 ? '' : `-${n}`}`;

function useNpcVitals(npc: Npc, roomCode: string | null, n: number) {
  const key = vitalsKey(npc, roomCode, n);
  const [vitals, setVitals] = useState<NpcVitals>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as Partial<NpcVitals> | null;
      if (saved && [saved.hp, saved.mp, saved.armor].every((n) => Number.isFinite(n))) {
        return {
          hp: Math.min(npc.hp, Math.max(0, saved.hp as number)),
          mp: Math.min(npc.mp, Math.max(0, saved.mp as number)),
          armor: Math.max(0, saved.armor as number),
        };
      }
    } catch {
      // unreadable or unavailable; start fresh
    }
    return fresh(npc);
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(vitals));
    } catch {
      // not remembered; harmless
    }
  }, [key, vitals]);

  return { vitals, setVitals, reset: () => setVitals(fresh(npc)) };
}

/** One non-player character's numbers, for the Keeper to run: tap any value to roll it for the
 * table (or only for the Keeper, with Secret). Rolls go through the room like anyone's, so the
 * server rolls them and they land in the same log, labelled with the character's name. */
function NpcCard({
  npc,
  name,
  vitals,
  setVitals,
  reset,
  onRemove,
}: {
  npc: Npc;
  /** As the rolls are labelled in the log: "Ghast 2" for one of a pack. */
  name: string;
  vitals: NpcVitals;
  setVitals: (update: (v: NpcVitals) => NpcVitals) => void;
  reset: () => void;
  /** Takes one of a pack out of the fight. */
  onRemove?: () => void;
}) {
  const { t } = useLocale();
  const { rollSkill, rollNotation } = useTable();
  const text = t.npcs[npc.id];
  const [secret, setSecret] = useState(false);
  // Remove asks for a second tap: it throws away the card's counters.
  const [confirmRemove, setConfirmRemove] = useState(false);
  // MP the Keeper means to pour into each caster-chosen spell, by spell id.
  const [chosenMp, setChosenMp] = useState<Record<string, number>>({});
  if (!text) return null;

  const label = (what: string) => `${name} · ${what}`;
  const roll = (what: string, value: number) => rollSkill({ skill: value, label: label(what), secret });
  const rollDice = (what: string, notation: string, onTotal?: (total: number) => void) =>
    rollNotation({ notation, label: label(what), secret }, (entry) => onTotal?.((entry.result as DiceRollResult).total));
  const several = npc.attacks.length > 1;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs uppercase tracking-widest text-brass">{text.tagline}</span>
        <label className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-paper-dim">
          <input
            type="checkbox"
            checked={secret}
            onChange={(e) => setSecret(e.target.checked)}
            className="h-4 w-4 accent-brass"
          />
          {t.table.secret}
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <ResourceTracker
          label={t.sheet.hp}
          current={vitals.hp}
          max={npc.hp}
          onChange={(hp) => setVitals((v) => ({ ...v, hp }))}
        />
        <ResourceTracker
          label={t.sheet.mp}
          current={vitals.mp}
          max={npc.mp}
          onChange={(mp) => setVitals((v) => ({ ...v, mp }))}
        />
        {hasArmor(npc) && (
          <ResourceTracker
            label={t.table.npcArmor}
            current={vitals.armor}
            onChange={(armor) => setVitals((v) => ({ ...v, armor }))}
          />
        )}
        <button
          type="button"
          onClick={reset}
          className={`flex min-h-14 items-center justify-center px-2 text-[11px] uppercase tracking-wider ${
            hasArmor(npc) || onRemove ? '' : 'col-span-2'
          } ${GHOST_BTN}`}
        >
          {t.table.npcReset}
        </button>
        {onRemove && (
          <button
            type="button"
            onClick={() => (confirmRemove ? onRemove() : setConfirmRemove(true))}
            onBlur={() => setConfirmRemove(false)}
            className={`flex min-h-14 items-center justify-center px-2 text-[11px] uppercase tracking-wider ${
              hasArmor(npc) ? 'col-span-2' : ''
            } ${confirmRemove ? 'border border-oxblood text-oxblood' : GHOST_BTN}`}
          >
            {confirmRemove ? t.table.npcRemoveConfirm : t.table.npcRemove}
          </button>
        )}
      </div>

      <div className="grid grid-cols-4 gap-2">
        {CHAR_ORDER.map((key) => {
          const value = npc.characteristics[key];
          if (value === undefined) return null;
          return (
            <button
              key={key}
              type="button"
              onClick={() => roll(t.characteristicNames[key], value)}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 py-1 ${GHOST_BTN}`}
            >
              <span className={LABEL}>{t.characteristicNames[key]}</span>
              <span className="font-display text-lg tabular-nums text-paper">{value}</span>
            </button>
          );
        })}
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
        {(
          [
            [t.table.npcBuild, npc.build],
            [t.table.npcDamageBonus, signed(npc.damageBonus)],
            [t.table.npcMove, npc.move],
            ...(npc.sanLoss ? ([[t.table.npcSanLoss, npc.sanLoss]] as const) : []),
          ] as const
        ).map(([name, value]) => (
          <div key={name} className="flex items-baseline justify-between gap-2 border-b border-ink-line/40 py-1">
            <dt className="truncate text-paper-dim">{name}</dt>
            <dd className="m-0 tabular-nums text-paper">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-2">
        {npc.attacks.map((attack) => {
          const name = text.rolls[attack.id] ?? t.table.npcAttack;
          const damage = damageNotation(attack.damage, npc.damageBonus);
          return (
            <div key={attack.id} className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => roll(name, attack.value)}
                className={`min-h-11 flex-1 px-3 text-xs uppercase tracking-wider ${GHOST_BTN}`}
              >
                {several ? name : t.table.npcAttack} {attack.value}
              </button>
              <button
                type="button"
                onClick={() => rollDice(several ? `${name} · ${t.table.npcDamage}` : t.table.npcDamage, damage)}
                className={`min-h-11 flex-1 px-3 text-xs uppercase tracking-wider ${GHOST_BTN}`}
              >
                {t.table.npcDamage} {damage}
              </button>
            </div>
          );
        })}
        {npc.armor && (
          <button
            type="button"
            // The roll sets the armour; from there the Keeper wears it down with − as it takes hits.
            onClick={() => rollDice(t.table.npcArmor, npc.armor as string, (armor) => setVitals((v) => ({ ...v, armor })))}
            className={`min-h-11 px-3 text-xs uppercase tracking-wider ${GHOST_BTN}`}
          >
            {t.table.npcArmor} {npc.armor}
          </button>
        )}
      </div>

      <div>
        {npc.rolls.map((r) => {
          const name = text.rolls[r.id] ?? r.id;
          return <ValueRow key={r.id} name={name} value={r.value} onRoll={() => roll(name, r.value)} />;
        })}
      </div>

      {npc.spells && npc.spells.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className={`m-0 ${LABEL}`}>{t.table.npcSpells}</h3>
          {npc.spells.map((spell) => {
            const detail = text.spellDetails?.[spell.id];
            if (!detail) return null;
            const spellName = detail.name;
            const chosen = spell.mp === 'chosen';
            // Never more than he has; never below one.
            const spend = Math.max(1, Math.min(chosenMp[spell.id] ?? 1, vitals.mp));
            // A rolled cost can't be known ahead, so one MP left is enough to try.
            const canCast = vitals.mp >= (typeof spell.mp === 'number' ? spell.mp : 1);
            function cast() {
              // Paying is the Keeper's to undo with + if the spell is called off; the opposed roll
              // goes to the room like any other, with the target rolling their own side.
              const pay = (mp: number) => setVitals((v) => ({ ...v, mp: Math.max(0, v.mp - mp) }));
              if (typeof spell.mp === 'number') pay(spell.mp);
              else if (chosen) pay(spend);
              else rollDice(`${spellName} · ${t.table.npcSpellCost(spell.mp)}`, spell.mp, pay);
              if (spell.opposed) {
                const value = npc.characteristics[spell.opposed];
                if (value !== undefined) roll(`${spellName} (${t.characteristicNames[spell.opposed]})`, value);
              }
            }
            return (
              <div key={spell.id} className="flex flex-col gap-2 border border-ink-line px-3 py-2.5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-display text-base text-paper">{detail.name}</span>
                  <span className="shrink-0 text-xs tabular-nums text-brass">
                    {chosen ? t.table.npcMpChosen : t.table.npcSpellCost(spell.mp, spell.sanCost)}
                  </span>
                </div>
                <p className="m-0 text-xs leading-relaxed text-paper-dim">{detail.casting}</p>
                <p className="m-0 text-sm leading-relaxed text-paper">{detail.effect}</p>
                {chosen && canCast && (
                  <div className="flex items-center justify-between gap-3">
                    <span className={LABEL}>{t.table.npcMpToSpend}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`${t.table.npcMpToSpend} −1`}
                        disabled={spend <= 1}
                        onClick={() => setChosenMp((m) => ({ ...m, [spell.id]: spend - 1 }))}
                        className={`h-11 w-11 text-lg disabled:opacity-40 ${GHOST_BTN}`}
                      >
                        −
                      </button>
                      <span className="w-8 text-center font-display text-lg tabular-nums text-paper">{spend}</span>
                      <button
                        type="button"
                        aria-label={`${t.table.npcMpToSpend} +1`}
                        disabled={spend >= vitals.mp}
                        onClick={() => setChosenMp((m) => ({ ...m, [spell.id]: spend + 1 }))}
                        className={`h-11 w-11 text-lg disabled:opacity-40 ${GHOST_BTN}`}
                      >
                        +
                      </button>
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={cast}
                  disabled={!canCast}
                  className={`min-h-11 px-3 text-xs uppercase tracking-wider disabled:opacity-40 ${GHOST_BTN}`}
                >
                  {!canCast
                    ? t.table.npcNotEnoughMp
                    : chosen && spell.hpPerMp
                      ? t.table.npcCastDamage(spend, spend * spell.hpPerMp)
                      : `${t.table.npcCast}${
                          spell.opposed && npc.characteristics[spell.opposed] !== undefined
                            ? ` · ${t.characteristicNames[spell.opposed]} ${npc.characteristics[spell.opposed]}`
                            : ''
                        }`}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {(text.spells || text.artifact) && (
        <dl className="flex flex-col gap-1.5 text-sm">
          {text.spells && (
            <div>
              <dt className={LABEL}>{npc.spells?.length ? t.table.npcOtherSpells : t.table.npcSpells}</dt>
              <dd className="m-0 text-paper">{text.spells}</dd>
            </div>
          )}
          {text.artifact && (
            <div>
              <dt className={LABEL}>{t.table.npcArtifact}</dt>
              <dd className="m-0 text-paper">{text.artifact}</dd>
            </div>
          )}
        </dl>
      )}

      <div>
        <h3 className={`mb-1 ${LABEL}`}>{t.table.npcNotes}</h3>
        <ul className="m-0 flex list-disc flex-col gap-1.5 pl-4 text-sm leading-relaxed text-paper-dim">
          {text.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function NpcSection({ npc, n = 1, onRemove }: { npc: Npc; n?: number; onRemove?: () => void }) {
  const { t } = useLocale();
  const { roomCode } = useTable();
  const { vitals, setVitals, reset } = useNpcVitals(npc, roomCode, n);
  const text = t.npcs[npc.id];
  if (!text) return null;
  const name = npc.pack ? `${text.one ?? text.name} ${n}` : text.name;

  return (
    <Section
      id={n === 1 ? `npc-${npc.id}` : `npc-${npc.id}-${n}`}
      title={name}
      summary={[
        `${t.sheet.hp} ${vitals.hp}/${npc.hp}`,
        `${t.sheet.mp} ${vitals.mp}/${npc.mp}`,
        ...(hasArmor(npc) ? [`${t.table.npcArmor} ${vitals.armor}`] : []),
      ].join(' · ')}
    >
      <NpcCard npc={npc} name={name} vitals={vitals} setVitals={setVitals} reset={reset} onRemove={onRemove} />
    </Section>
  );
}

/** Which of a pack are in the fight, by number, and the number the next one gets. Numbers are
 * never reused within a room, so "Ghast 2" in the log is always the same ghast. */
interface PackState {
  members: number[];
  next: number;
}

/** A pack starts with one in the fight, as the lone card did before there were packs. */
const FRESH_PACK: PackState = { members: [1], next: 2 };

function usePack(npc: Npc, roomCode: string | null) {
  const key = `coc7-npc-${roomCode ?? 'none'}-${npc.id}-pack`;
  const [pack, setPack] = useState<PackState>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as Partial<PackState> | null;
      if (
        saved &&
        Array.isArray(saved.members) &&
        saved.members.every((m) => Number.isInteger(m) && m > 0) &&
        Number.isInteger(saved.next) &&
        (saved.next as number) > Math.max(0, ...saved.members)
      ) {
        return { members: saved.members, next: saved.next as number };
      }
    } catch {
      // unreadable or unavailable; start with one
    }
    return FRESH_PACK;
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(pack));
    } catch {
      // not remembered; harmless
    }
  }, [key, pack]);

  return {
    members: pack.members,
    add: () => setPack((p) => ({ members: [...p.members, p.next], next: p.next + 1 })),
    remove: (n: number) => {
      try {
        localStorage.removeItem(vitalsKey(npc, roomCode, n));
      } catch {
        // nothing to clear
      }
      setPack((p) => ({ ...p, members: p.members.filter((m) => m !== n) }));
    },
  };
}

/** Several of a breed at once (ghasts, degenerates): a card for each one in the fight, and a
 * button to bring in another. */
function PackSection({ npc }: { npc: Npc }) {
  const { t } = useLocale();
  const { roomCode } = useTable();
  const { members, add, remove } = usePack(npc, roomCode);
  const text = t.npcs[npc.id];
  if (!text) return null;

  return (
    <div className="flex flex-col gap-2">
      {members.map((n) => (
        <NpcSection key={n} npc={npc} n={n} onRemove={() => remove(n)} />
      ))}
      <button
        type="button"
        onClick={add}
        className={`flex min-h-12 items-center justify-between gap-3 px-4 text-left ${GHOST_BTN}`}
      >
        <span className={LABEL}>{t.table.npcAdd(text.one ?? text.name)}</span>
        <span className="text-sm tabular-nums text-paper-dim">
          {text.name} · {members.length}
        </span>
      </button>
    </div>
  );
}

/** The Keeper's cast for this room's scenario. Nothing for a free table or a scenario without any. */
export default function NpcPanel() {
  const { scenario } = useTable();
  return (
    <>
      {npcsFor(scenario).map((npc) => (npc.pack ? <PackSection key={npc.id} npc={npc} /> : <NpcSection key={npc.id} npc={npc} />))}
    </>
  );
}
