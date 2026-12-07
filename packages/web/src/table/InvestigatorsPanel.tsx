import { derivedStats, type Characteristics } from 'coc7-engine';
import type { Player, SharedSheet } from 'coc7-protocol';
import { useLocale } from '../i18n/LocaleContext';
import { useTable } from './TableContext';
import Section from './Section';
import { LABEL } from './styles';

// Same order as the Characters sheet and the roll picker.
const CHAR_ORDER: (keyof Characteristics)[] = ['STR', 'CON', 'DEX', 'INT', 'SIZ', 'POW', 'APP', 'EDU'];

/** "45/60": SAN and Luck against what the investigator started with (as on the player's own
 * screen), or the bare number when there's no starting value (an older app sent none). */
const outOf = (current: number, starting: number | undefined) => (starting ? `${current}/${starting}` : `${current}`);

/** A damage bonus as a stat block writes it: signed, or a plain 0. */
const signed = (bonus: string) => (bonus === '0' || bonus.startsWith('-') ? bonus : `+${bonus}`);

/** One number with its label, the size of a characteristic tile. `alert` marks a value the Keeper
 * should notice (no hit points left, a major-wound level of damage). */
function Stat({ label, value, alert = false }: { label: string; value: string | number; alert?: boolean }) {
  return (
    <div className="flex min-h-14 flex-col items-center justify-center gap-0.5 border border-ink-line py-1">
      <span className={LABEL}>{label}</span>
      <span className={`font-display text-lg tabular-nums ${alert ? 'text-oxblood' : 'text-paper'}`}>{value}</span>
    </div>
  );
}

/** Everything about one player's investigator that the Keeper might want mid-scene, read-only:
 * it's the player's sheet, kept on their device, and updates here as they change it. */
function SheetCard({ sheet }: { sheet: SharedSheet }) {
  const { t } = useLocale();
  const derived = derivedStats(sheet.characteristics, sheet.age);
  // Losing a fifth of the session's starting Sanity within the session means indefinite insanity.
  const indefiniteAt = Math.floor(sheet.startingSan / 5);
  const hpLost = derived.hitPoints - sheet.currentHp;
  const skills = [...sheet.skills].sort((a, b) => a.name.localeCompare(b.name));
  const skillValue = (name: string) => sheet.skills.find((s) => s.name === name)?.value;

  return (
    <div className="flex flex-col gap-4">
      {(sheet.occupation || sheet.age > 0) && (
        <p className="m-0 text-sm text-paper-dim">
          {[sheet.occupation, sheet.age > 0 ? t.table.sheetAge(sheet.age) : ''].filter(Boolean).join(' · ')}
        </p>
      )}

      <div className="grid grid-cols-4 gap-2">
        <Stat
          label={t.sheet.hp}
          value={`${sheet.currentHp}/${derived.hitPoints}`}
          alert={sheet.currentHp <= 0 || hpLost * 2 >= derived.hitPoints}
        />
        <Stat label={t.sheet.mp} value={`${sheet.currentMp}/${derived.magicPoints}`} />
        <Stat label={t.sheet.san} value={outOf(sheet.currentSan, sheet.startingSan)} alert={sheet.currentSan <= 0} />
        <Stat label={t.sheet.luck} value={outOf(sheet.currentLuck, sheet.startingLuck)} />
      </div>
      <p
        className={`m-0 text-xs ${
          indefiniteAt > 0 && sheet.sanLostThisSession >= indefiniteAt ? 'text-oxblood' : 'text-paper-dim'
        }`}
      >
        {t.table.sheetSanLost(sheet.sanLostThisSession, indefiniteAt)}
      </p>

      <div className="flex flex-col gap-2">
        <h4 className={`m-0 ${LABEL}`}>{t.sheet.characteristics}</h4>
        <div className="grid grid-cols-4 gap-2">
          {CHAR_ORDER.map((key) => (
            <Stat key={key} label={t.characteristicNames[key]} value={sheet.characteristics[key]} />
          ))}
        </div>
        {/* Stacked: "Бонус шкоди" doesn't fit a third of the Keeper's column. */}
        <dl className="m-0 grid grid-cols-1 text-sm">
          {(
            [
              [t.table.npcBuild, derived.build],
              [t.table.npcDamageBonus, signed(derived.damageBonus)],
              [t.table.npcMove, derived.move],
            ] as const
          ).map(([name, value]) => (
            <div key={name} className="flex items-baseline justify-between gap-2 border-b border-ink-line/40 py-1">
              <dt className="truncate text-paper-dim">{name}</dt>
              <dd className="m-0 tabular-nums text-paper">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {sheet.weapons.length > 0 && (
        <div className="flex flex-col gap-1">
          <h4 className={`m-0 ${LABEL}`}>{t.sheet.weapons}</h4>
          {sheet.weapons.map((w, i) => {
            const value = skillValue(w.skill);
            return (
              <div key={i} className="flex flex-wrap items-baseline justify-between gap-x-3 border-b border-ink-line/40 py-1 text-sm">
                <span className="text-paper">{w.name}</span>
                <span className="tabular-nums text-paper-dim">
                  {w.skill}
                  {value !== undefined && ` ${value}`} · {w.damage}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex flex-col gap-1">
        <h4 className={`m-0 ${LABEL}`}>{t.sheet.skills}</h4>
        <dl className="m-0 grid grid-cols-1 gap-x-4 text-sm sm:grid-cols-2">
          {skills.map((s, i) => (
            <div key={i} className="flex items-baseline justify-between gap-2 border-b border-ink-line/40 py-1">
              <dt className="truncate text-paper-dim">{s.name}</dt>
              <dd className="m-0 tabular-nums text-paper">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

function InvestigatorSection({ player, sheet }: { player: Player; sheet: SharedSheet | undefined }) {
  const { t } = useLocale();
  const name = sheet?.name.trim() || player.name;
  const summary = sheet
    ? `${t.sheet.hp} ${sheet.currentHp} · ${t.sheet.san} ${sheet.currentSan} · ${t.sheet.luck} ${sheet.currentLuck}`
    : t.table.sheetPending;
  return (
    <Section
      id={`investigator-${player.characterKey ?? player.id}`}
      title={player.connected ? name : `${name} — ${t.table.playerAway}`}
      summary={summary}
    >
      {sheet ? <SheetCard sheet={sheet} /> : <p className="m-0 text-sm text-paper-dim">{t.table.sheetPending}</p>}
    </Section>
  );
}

/** For the Keeper: each player's investigator, one folding card apiece, in the order they joined. */
export default function InvestigatorsPanel() {
  const { players, sheets } = useTable();
  const seated = players.filter((p) => !p.isKeeper);
  if (seated.length === 0) return null;
  return (
    <div className="flex flex-col gap-3">
      {seated.map((p) => (
        <InvestigatorSection key={p.id} player={p} sheet={sheets[p.id]} />
      ))}
    </div>
  );
}
