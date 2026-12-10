'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useLang, writeLangCookie } from '../../i18n';

/**
 * Clerk's screens take their language from the server (cookie → localization prop).
 * When the visitor flips PT/EN in the header, save the cookie and re-render the server tree.
 */
export function LangSync() {
  const { lang } = useLang();
  const router = useRouter();
  const rendered = useRef(lang);

  useEffect(() => {
    if (lang === rendered.current) return;
    rendered.current = lang;
    writeLangCookie(lang);
    router.refresh();
  }, [lang, router]);

  return null;
}
