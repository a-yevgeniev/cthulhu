import { useEffect, useRef, useState } from 'react';
import { useLocale } from '../i18n/LocaleContext';
import { useTable } from './TableContext';
import type { KeeperAlert } from './alertRules';
import { LABEL } from './styles';

/** How long a new alert stays up as a toast, for a Keeper scrolled away from the list. */
const TOAST_MS = 8000;

function AlertCard({ alert, onDismiss }: { alert: KeeperAlert; onDismiss?: () => void }) {
  const { t } = useLocale();
  const time = new Date(alert.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const named = { ...alert, name: alert.name.trim() || t.characters.unnamed };
  return (
    <div className="flex items-start gap-3 border border-oxblood/70 bg-ink-raised px-4 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-oxblood">
            {t.keeperAlerts.title[alert.kind]}
          </span>
          <span className="text-[10px] tabular-nums text-paper-dim">{time}</span>
        </div>
        <p className="m-0 text-sm leading-snug text-paper">{t.keeperAlerts.body(named)}</p>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t.table.dismiss}
          className="-mr-2 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center text-xl leading-none text-paper-dim transition-colors hover:text-paper"
        >
          ×
        </button>
      )}
    </div>
  );
}

/**
 * The Keeper's notices when the players' sheets set off a rule (temporary insanity, a major wound
 * …): a list at the top of the room until dismissed, and the newest as a toast for a few seconds,
 * since the Keeper is often scrolled down to an NPC or a handout. Only the Keeper has any.
 */
export default function KeeperAlerts() {
  const { t } = useLocale();
  const { isKeeper, alerts, dismissAlert, clearAlerts } = useTable();
  const newest = alerts[0];
  const seen = useRef(newest?.id);
  const [toast, setToast] = useState<KeeperAlert | null>(null);

  useEffect(() => {
    if (!newest || newest.id === seen.current) return;
    seen.current = newest.id;
    setToast(newest);
    const timer = window.setTimeout(() => setToast(null), TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [newest]);

  if (!isKeeper || alerts.length === 0) return null;
  const toastStillListed = toast && alerts.some((a) => a.id === toast.id);

  return (
    <>
      <section aria-live="polite" className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className={`m-0 ${LABEL}`}>{t.keeperAlerts.heading}</h2>
          {alerts.length > 1 && (
            <button
              type="button"
              onClick={clearAlerts}
              className="min-h-9 text-[11px] uppercase tracking-wider text-paper-dim transition-colors hover:text-paper"
            >
              {t.keeperAlerts.clearAll}
            </button>
          )}
        </div>
        {alerts.map((a) => (
          <AlertCard key={a.id} alert={a} onDismiss={() => dismissAlert(a.id)} />
        ))}
      </section>
      {toastStillListed && (
        // The list above is what screen readers hear; this is for eyes.
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-[calc(3.75rem+env(safe-area-inset-top))] z-20 flex justify-center px-4"
        >
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setToast(null)}
            className="log-row-in pointer-events-auto w-full max-w-md text-left shadow-lg"
          >
            <AlertCard alert={toast} />
          </button>
        </div>
      )}
    </>
  );
}
