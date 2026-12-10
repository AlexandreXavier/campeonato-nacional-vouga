'use client';

import { useEffect, useState } from 'react';
import { useLang } from '../i18n';

function remaining(target: number) {
  const ms = Math.max(0, target - Date.now());
  return {
    days: Math.floor(ms / 864e5),
    hours: Math.floor((ms / 36e5) % 24),
    minutes: Math.floor((ms / 6e4) % 60),
    seconds: Math.floor((ms / 1e3) % 60),
  };
}

/** Live countdown to `target` (ms since epoch), ticking every second. */
export function Countdown({ target, dark = false }: { target: number; dark?: boolean }) {
  const { t } = useLang();
  const [left, setLeft] = useState(() => remaining(target));

  useEffect(() => {
    const id = setInterval(() => setLeft(remaining(target)), 1000);
    return () => clearInterval(id);
  }, [target]);

  const units = [
    { value: left.days, label: t('days') },
    { value: left.hours, label: t('hours') },
    { value: left.minutes, label: t('minutes') },
    { value: left.seconds, label: t('seconds') },
  ];

  return (
    <div className="flex gap-3 sm:gap-5" data-qa="countdown">
      {units.map((u) => (
        <div key={u.label} className="text-center">
          <div className={`min-w-[64px] font-display text-4xl tabular-nums sm:min-w-[84px] sm:text-6xl ${dark ? 'text-ink' : 'text-paper'}`}>
            {String(u.value).padStart(2, '0')}
          </div>
          <div className={`mt-1 text-[10px] uppercase tracking-[0.2em] ${dark ? 'text-slate' : 'text-accent'}`}>{u.label}</div>
        </div>
      ))}
    </div>
  );
}
