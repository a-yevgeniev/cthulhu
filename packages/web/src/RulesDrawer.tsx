import type { ReactNode } from 'react';
import { useLocale } from './i18n/LocaleContext';
import Drawer from './table/Drawer';
import { RULES, type RulesBlock } from './rules';
import { LEVEL_TEXT } from './successLevel';

/** `**bold**` and `` `code` `` inside one line of rules text. */
function Inline({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|`(.+?)`/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    parts.push(
      m[1] !== undefined ? (
        <strong key={m.index} className="font-semibold text-paper">
          {m[1]}
        </strong>
      ) : (
        <span key={m.index} className="whitespace-nowrap font-mono text-[0.92em] text-brass">
          {m[2]}
        </span>
      ),
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

function Block({ block }: { block: RulesBlock }) {
  if (block.kind === 'p') {
    return (
      <p className="mt-2 text-sm leading-relaxed text-paper-dim">
        <Inline text={block.text} />
      </p>
    );
  }
  if (block.kind === 'list') {
    return (
      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-paper-dim marker:text-brass/70">
        {block.items.map((item, i) => (
          <li key={i}>
            <Inline text={item} />
          </li>
        ))}
      </ul>
    );
  }
  // Same colours as the result bands elsewhere in the app, so the table teaches what they mean.
  return (
    <table className="mt-2 w-full border-collapse text-sm">
      <tbody>
        {block.rows.map((row) => (
          <tr key={row.level} className="border-b border-ink-line/60">
            <th scope="row" className={`py-1.5 pr-3 text-left align-top font-semibold ${LEVEL_TEXT[row.level]}`}>
              {row.label}
            </th>
            <td className="py-1.5 tabular-nums text-paper-dim">{row.need}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The quick rules for new players, in the current language, in a side panel over any screen. */
export default function RulesDrawer({ onClose }: { onClose: () => void }) {
  const { locale, t } = useLocale();
  return (
    <Drawer title={t.rules.title} onClose={onClose}>
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        {RULES[locale].map((section) => (
          <section key={section.heading} className="mt-5">
            <h3 className="m-0 font-display text-base tracking-wide text-brass">{section.heading}</h3>
            {section.blocks.map((block, i) => (
              <Block key={i} block={block} />
            ))}
          </section>
        ))}
      </div>
    </Drawer>
  );
}
