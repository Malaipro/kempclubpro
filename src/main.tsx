import { createRoot, hydrateRoot } from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'
import { AuthProvider } from '@/hooks/useAuth'
import App from './App.tsx'
import './index.css'
import { captureUtmFromUrl } from '@/lib/utmCapture'
import { captureRefFromUrl } from '@/lib/refCapture'

captureRefFromUrl();
captureUtmFromUrl();

const container = document.getElementById("root")!;
const application = (
  <HelmetProvider>
    <AuthProvider>
      <App />
    </AuthProvider>
  </HelmetProvider>
);
const isPrerenderedHome = container.dataset.prerendered === 'home'
  && window.location.pathname === '/'
  && !['kemp-app.ru', 'www.kemp-app.ru'].includes(window.location.hostname);

if (isPrerenderedHome) {
  hydrateRoot(container, application);
} else {
  // Статический HTML относится только к публичной главной; другие маршруты остаются SPA.
  container.replaceChildren();
  createRoot(container).render(application);
}
