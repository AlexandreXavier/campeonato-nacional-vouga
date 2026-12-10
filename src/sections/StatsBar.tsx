'use client';

import { tr, useLang } from '../i18n';
import { stats } from '../content/site';
import { Anchor, MapPin, Wind } from '../components/icons';

const ICONS = [Wind, Anchor, null, MapPin];

/** Hairline dividers come from `gap-px` on a `bg-sea/30` grid, not borders. */
export function StatsBar() {
  const { lang } = useLang();

  return (
    <section className="border-b border-mist bg-ink text-paper">
      <div className="mx-auto grid max-w-[1400px] grid-cols-2 gap-px bg-sea/30 lg:grid-cols-4">
        {stats.map(({ value, label }, i) => {
          const Icon = ICONS[i];
          return (
            <div key={value.en} className="flex items-center gap-4 bg-ink px-6 py-8">
              {Icon && <Icon className="h-8 w-8 shrink-0 text-accent" strokeWidth={1.5} />}
              <div>
                <div className="font-display text-2xl lg:text-3xl">{tr(value, lang)}</div>
                <div className="text-xs uppercase tracking-widest text-sand/60">{tr(label, lang)}</div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
