import { useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import CommercialPage from './pages/CommercialPage';
import MoviesWebSeriesPage from './pages/MoviesWebSeriesPage';
import ContactPage from './pages/ContactPage';
import FeaturesPage from './pages/FeaturesPage';
import CustomPage from './pages/CustomPage';
import SignatureLoader from './components/SignatureLoader';
import { SiteProvider, useSite } from './context/SiteContext';

const AdminApp = lazy(() => import('./admin/AdminApp.jsx'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

function PreviewBanner() {
  const { preview } = useSite();
  if (!preview) return null;
  return (
    <div className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 border border-white/25 bg-[#141414]/95 px-5 py-2.5 text-xs tracking-[0.14em] text-white shadow-2xl backdrop-blur-md">
      <span className="h-2 w-2 rounded-full bg-amber-400" />
      <span className="uppercase">Draft Preview Mode</span>
      <a
        href="/admin"
        className="border-l border-[#2A2A2A] pl-3 text-[#A3A3A3] hover:text-white"
      >
        Back to Admin
      </a>
    </div>
  );
}

function AppShell() {
  const location = useLocation();
  const { siteInfo } = useSite();
  const isAdmin = location.pathname.startsWith('/admin');

  if (isAdmin) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#0A0A0A] text-xs uppercase tracking-[0.22em] text-[#9E9E9E]">
            Loading CMS Admin…
          </div>
        }
      >
        <AdminApp />
      </Suspense>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#0A0A0A] text-[#F5F5F5]">
      <SignatureLoader
        name={siteInfo?.fullName || 'Himani Khandagale'}
        subtitle={siteInfo?.title || 'Production Designer (PD)'}
      />
      <Navbar />
      <div className="flex-1">
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<HomePage />} />
            <Route path="/commercial" element={<CommercialPage />} />
            <Route path="/movies-web-series" element={<MoviesWebSeriesPage />} />
            <Route path="/features" element={<FeaturesPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/:slug" element={<CustomPage />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </AnimatePresence>
      </div>
      <Footer />
      <PreviewBanner />
    </div>
  );
}

export default function App() {
  return (
    <SiteProvider>
      <BrowserRouter>
        <ScrollToTop />
        <AppShell />
      </BrowserRouter>
    </SiteProvider>
  );
}
