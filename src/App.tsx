import { useEffect } from 'react';
import { Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { Home } from './pages/Home';
import { ChampionshipPage } from './pages/ChampionshipPage';
import { ProgrammePage } from './pages/ProgrammePage';
import { FleetPage } from './pages/FleetPage';
import { SailorInfoPage } from './pages/SailorInfoPage';
import { FaqPage } from './pages/FaqPage';
import { VenuePage } from './pages/VenuePage';
import { LogisticsPage } from './pages/LogisticsPage';
import { AccommodationPage } from './pages/AccommodationPage';
import { NewsPage } from './pages/NewsPage';
import { NewsArticlePage } from './pages/NewsArticlePage';
import { GalleryPage } from './pages/GalleryPage';
import { PartnersPage } from './pages/PartnersPage';
import { ContactPage } from './pages/ContactPage';
import { SponsorshipPage } from './pages/SponsorshipPage';
import { EntriesPage } from './pages/EntriesPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { NotFoundPage } from './pages/NotFoundPage';

/** Shared shell for public pages: header, footer, scroll reset. */
function Layout() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/campeonato" element={<ChampionshipPage />} />
        <Route path="/programa" element={<ProgrammePage />} />
        <Route path="/frota" element={<FleetPage />} />
        <Route path="/informacao-velejadores" element={<SailorInfoPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/sede" element={<VenuePage />} />
        <Route path="/logistica" element={<LogisticsPage />} />
        <Route path="/alojamento" element={<AccommodationPage />} />
        <Route path="/noticias" element={<NewsPage />} />
        <Route path="/noticias/:slug" element={<NewsArticlePage />} />
        <Route path="/galeria" element={<GalleryPage />} />
        <Route path="/parceiros" element={<PartnersPage />} />
        <Route path="/contacto" element={<ContactPage />} />
        <Route path="/patrocinio" element={<SponsorshipPage />} />
        <Route path="/inscricoes" element={<EntriesPage />} />
        <Route path="/documentos" element={<DocumentsPage kind="documents" />} />
        <Route path="/resultados" element={<DocumentsPage kind="results" />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
