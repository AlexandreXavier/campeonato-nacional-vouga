import type { ReactNode } from 'react';
import { Header } from '../../components/Header';
import { Footer } from '../../components/Footer';
import { ScrollReset } from '../../components/ScrollReset';

/** Shared shell for public pages: header, footer, scroll reset. The 404 renders outside it. */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollReset />
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
