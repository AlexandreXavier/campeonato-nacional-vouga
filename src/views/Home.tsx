'use client';

import { Hero } from '../sections/Hero';
import { StatsBar } from '../sections/StatsBar';
import { CountdownSection } from '../sections/CountdownSection';
import { Championship } from '../sections/Championship';
import { Programme } from '../sections/Programme';
import { SailingInRia } from '../sections/SailingInRia';
import { LatestNews } from '../sections/LatestNews';

export function Home() {
  return (
    <div>
      <Hero />
      <StatsBar />
      <CountdownSection />
      <Championship />
      <Programme />
      <SailingInRia />
      <LatestNews />
    </div>
  );
}
