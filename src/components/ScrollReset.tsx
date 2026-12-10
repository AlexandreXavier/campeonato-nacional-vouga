'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/** On every page change: smooth-scroll to the `#hash` target if there is one, otherwise jump to the top. */
export function ScrollReset() {
  const pathname = usePathname();
  useEffect(() => {
    const hash = window.location.hash;
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
