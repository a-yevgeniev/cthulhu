import { useLocale } from './i18n/LocaleContext';

interface ThresholdTrackProps {
  regular: number;
  hard: number;
  extreme: number;
  /** 0-100, or undefined to leave the marker parked at 0. */
  roll?: number;
  fumble?: boolean;
}

/** Closest two threshold numbers may sit, in percent of the bar, before the lower one is left
 * out so they don't run into each other (low skills squeeze all three near 0). */
const MIN_GAP = 7;

export default function ThresholdTrack({ regular, hard, extreme, roll, fumble }: ThresholdTrackProps) {
  const { t } = useLocale();
  const failWidth = 100 - regular;
  const regularWidth = regular - hard;
  const hardWidth = hard - extreme;
  const extremeWidth = extreme;

  // Each number sits under the boundary it names, on the same 0-100 scale as the bar and the
  // marker. Regular, the one a roll is mostly measured against, always shows.
  const ticks: number[] = [];
  for (const value of [regular, hard, extreme]) {
    const last = ticks.at(-1);
    if (value > 0 && (last === undefined || last - value >= MIN_GAP)) ticks.push(value);
  }

  const key = [
    { label: t.difficulty.extreme, swatch: 'bg-verdigris' },
    { label: t.difficulty.hard, swatch: 'bg-verdigris/50' },
    { label: t.difficulty.regular, swatch: 'bg-paper/30' },
  ];

  return (
    <div>
      <div className="track">
        <div style={{ width: `${extremeWidth}%` }} className="bg-verdigris" />
        <div style={{ width: `${hardWidth}%` }} className="bg-verdigris/50" />
        <div style={{ width: `${regularWidth}%` }} className="bg-paper/30" />
        <div style={{ width: `${failWidth}%` }} className="bg-ink-line" />
        <div className={`track-marker ${fumble ? 'fumble' : ''}`} style={{ left: `${roll ?? 0}%` }} />
      </div>
      <div className="relative mt-1.5 h-4 text-[11px] tabular-nums text-paper-dim" aria-hidden="true">
        {ticks.map((value) => (
          <span
            key={value}
            className="absolute top-0"
            style={{
              left: `${value}%`,
              // Centred under the boundary, but kept inside the bar at either end.
              transform: value < 4 ? 'none' : value > 96 ? 'translateX(-100%)' : 'translateX(-50%)',
            }}
          >
            {value}
          </span>
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] uppercase tracking-wider text-paper-dim">
        {key.map(({ label, swatch }) => (
          <li key={label} className="flex items-center gap-1.5">
            <span className={`inline-block h-2 w-2 ${swatch}`} aria-hidden="true" />
            {label}
          </li>
        ))}
      </ul>
      <p className="sr-only">
        {t.difficulty.extreme} {extreme}, {t.difficulty.hard} {hard}, {t.difficulty.regular} {regular}
      </p>
    </div>
  );
}
