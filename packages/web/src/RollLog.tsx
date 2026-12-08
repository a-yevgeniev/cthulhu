import DiceGroups from './DiceGroups';
import { useRollLog, type LogEntry, type SkillLogEntry } from './RollLogContext';
import { rollDisplay } from './successLevel';
import { useLocale } from './i18n/LocaleContext';
import type { Translations } from './i18n/translations';
import EldritchMark from './EldritchMark';
import CompassRose from './CompassRose';

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

/** A skill roll as it was made. Push and Spend Luck live at the Table, where the Keeper sees them;
 * entries from before still show that they were pushed or had Luck spent on them. */
function SkillEntryCard({ entry, t }: { entry: SkillLogEntry; t: Translations }) {
  const { result } = entry;
  const style = rollDisplay(result, t);

  return (
    <div className="log-row-in flex flex-col gap-2 border-b border-ink-line/60 py-3">
      <div className="flex items-center justify-between text-[11px] text-paper-dim">
        <span>{formatTime(entry.timestamp)}</span>
        <span>
          {t.rollLog.skillLine(result.skill, t.difficulty[result.difficulty])}
          {result.modifierDice !== 0 && t.rollLog.modifierDice(result.modifierDice)}
          {result.pushed && t.rollLog.pushed}
          {result.luckSpent > 0 && t.rollLog.luckSpent(result.luckSpent)}
        </span>
      </div>

      <div className="flex items-baseline gap-3">
        <span className={`font-display text-3xl tabular-nums ${style.textClass}`}>{result.roll}</span>
        {result.level === 'fumble' && <EldritchMark size={22} className="shrink-0 text-oxblood" />}
        <span className={`text-[10px] font-semibold uppercase tracking-[.12em] ${style.textClass}`}>
          {style.label}
        </span>
      </div>
    </div>
  );
}

function NotationEntryCard({ entry }: { entry: Extract<LogEntry, { kind: 'notation' }> }) {
  return (
    <div className="log-row-in flex flex-col gap-2 border-b border-ink-line/60 py-3">
      <div className="flex items-center justify-between text-[11px] text-paper-dim">
        <span>{formatTime(entry.timestamp)}</span>
        <span>{entry.result.notation}</span>
      </div>
      <div className="flex items-center justify-between">
        <span className="font-display text-3xl tabular-nums text-paper">{entry.result.total}</span>
      </div>
      <DiceGroups groups={entry.result.groups} spinKey={0} />
    </div>
  );
}

export default function RollLog() {
  const { t } = useLocale();
  const { entries, clear } = useRollLog();

  return (
    <div className="mx-auto flex max-w-md flex-col gap-2 px-4 py-6">
      {entries.length > 0 && (
        <div className="flex justify-end pb-2">
          <button
            type="button"
            onClick={clear}
            className="text-[11px] uppercase tracking-wider text-paper-dim transition-colors hover:text-brass"
          >
            {t.rollLog.clear}
          </button>
        </div>
      )}

      {entries.length === 0 && (
        <div className="flex flex-col items-center pt-8">
          <CompassRose size={160} className="text-brass opacity-20" />
          <p className="-mt-6 text-center text-sm text-paper-dim">{t.rollLog.empty}</p>
        </div>
      )}

      <div className="flex flex-col">
        {entries.map((entry) =>
          entry.kind === 'skill' ? (
            <SkillEntryCard key={entry.id} entry={entry} t={t} />
          ) : (
            <NotationEntryCard key={entry.id} entry={entry} />
          ),
        )}
      </div>
    </div>
  );
}
