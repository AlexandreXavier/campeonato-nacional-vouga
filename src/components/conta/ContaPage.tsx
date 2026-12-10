import type { ReactNode } from 'react';

/** Account-area page: a short navy band with kicker and title (same type as PageHero), then a sand body. */
export function ContaPage({ kicker, title, children }: { kicker: string; title: string; children: ReactNode }) {
  return (
    <>
      <section className="bg-abyss pt-32 pb-10">
        <div className="mx-auto w-full max-w-[1400px] px-4 lg:px-8">
          <div className="mb-3 text-xs uppercase tracking-[0.3em] text-accent">{kicker}</div>
          <h1 className="font-display text-4xl uppercase leading-[0.95] text-paper sm:text-5xl">{title}</h1>
        </div>
      </section>
      <section className="bg-sand py-12 lg:py-16">
        <div className="mx-auto w-full max-w-[1400px] px-4 lg:px-8">{children}</div>
      </section>
    </>
  );
}
