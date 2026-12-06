import { useState } from 'react';
import { useLocale } from './i18n/LocaleContext';
import type { Locale } from './i18n/translations';
import { BookIcon } from './icons';
import RulesDrawer from './RulesDrawer';

const LOCALES: Locale[] = ['en', 'uk'];

export default function AppHeader({ title }: { title: string }) {
  const { locale, setLocale, t } = useLocale();
  // The rules open over whatever screen is showing, so a player mid-roll at the Table doesn't
  // lose their place to look something up.
  const [rulesOpen, setRulesOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-ink-line/80 bg-ink/80 px-4 py-2 pt-[calc(0.5rem+env(safe-area-inset-top))] backdrop-blur-md">
        <h1 className="truncate font-display text-lg tracking-wide text-paper">{title}</h1>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setRulesOpen(true)}
            aria-haspopup="dialog"
            className="flex min-h-10 items-center gap-1.5 border border-ink-line px-2.5 text-[11px] font-medium uppercase tracking-wider text-paper-dim transition-colors hover:text-brass"
          >
            <BookIcon className="h-4 w-4" />
            {t.rules.open}
          </button>
          <div className="flex overflow-hidden border border-ink-line text-[11px]">
            {LOCALES.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLocale(l)}
                className={`min-h-10 min-w-10 px-2.5 font-medium uppercase transition-colors ${
                  locale === l ? 'bg-brass text-ink' : 'text-paper-dim'
                }`}
              >
                {l === 'en' ? 'EN' : 'UA'}
              </button>
            ))}
          </div>
        </div>
      </header>
      {/* Outside the header: its backdrop-blur would make it the containing block of the drawer's
        `position: fixed`, pinning the panel inside the header bar. */}
      {rulesOpen && <RulesDrawer onClose={() => setRulesOpen(false)} />}
    </>
  );
}
