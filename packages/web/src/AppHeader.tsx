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
      <header className="sticky top-0 z-10 border-b border-ink-line/80 bg-ink/80 px-4 py-2 pt-[calc(0.5rem+env(safe-area-inset-top))] backdrop-blur-md">
        {/* The bar spans the window; what's on it keeps to the width of the widest page (the
            Table's two columns), so on a desktop it doesn't run to the window's edges. */}
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          {/* The screen's name, and under it what the whole app is: a first-time visitor (an invite
              link, a shared URL) otherwise learns that only from the dice. */}
          <div className="min-w-0">
            <h1 className="truncate font-display text-lg leading-tight tracking-wide text-paper">{title}</h1>
            <p className="truncate text-[11px] text-paper-dim">{t.tabs.app}</p>
          </div>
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
        </div>
      </header>
      {/* Outside the header: its backdrop-blur would make it the containing block of the drawer's
        `position: fixed`, pinning the panel inside the header bar. */}
      {rulesOpen && <RulesDrawer onClose={() => setRulesOpen(false)} />}
    </>
  );
}
