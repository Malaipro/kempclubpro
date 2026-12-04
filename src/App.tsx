
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { lazy, Suspense } from "react";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import { Auth } from "./pages/Auth";
import { Dashboard } from "./pages/Dashboard";
import ClubResidents from "./pages/ClubResidents";
import Join from "./pages/Join";
import { PasswordChangeGuard } from "./components/PasswordChangeGuard";
const ChangePassword = lazy(() => import("./pages/ChangePassword"));

// Lazy load admin pages
const AdminViewParticipant = lazy(() => import("./pages/AdminViewParticipant"));
// Lazy load Telegram Mini App — изолирован от основного приложения, без useAuth
const TelegramApp = lazy(() => import("./pages/TelegramApp"));
// OAuth consent screen for MCP agent integrations
const OAuthConsent = lazy(() => import("./pages/OAuthConsent"));
// Веб-версия Mini App (kemp-app.ru)
const WebApp = lazy(() => import("./pages/WebApp"));
const AppLogin = lazy(() => import("./pages/AppLogin"));
const AppResetPassword = lazy(() => import("./pages/AppResetPassword"));
const ResidentCheckinsPreview = import.meta.env.DEV
  ? lazy(() => import('./components/web-app/ResidentCheckinsPreview')) : null;
const ResidentGoalPreview = import.meta.env.DEV
  ? lazy(() => import('./components/web-app/ResidentGoalPreview')) : null;
const BroadcastPushPreview = import.meta.env.DEV
  ? lazy(() => import('./components/web-app/BroadcastPushPreview')) : null;
const ClubRecurringPreview = import.meta.env.DEV
  ? lazy(() => import('./components/schedule/ClubRecurringPreview')) : null;

const queryClient = new QueryClient();

const isAppHost = () => {
  const host = window.location.hostname;
  return host === 'kemp-app.ru' || host === 'www.kemp-app.ru';
};

// На домене kemp-app.ru корень ведёт сразу в кабинет; на kempclub.pro — лендинг.
const RootRoute = () => isAppHost() ? <Navigate to="/app" replace /> : <Index />;

const NonHomeHead = () => {
  const { pathname } = useLocation();
  if (pathname === '/' && !isAppHost()) return null;

  return (
    <Helmet defaultTitle="КЭМП" defer={false}>
      <meta name="robots" content="noindex,follow" />
    </Helmet>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner position="top-right" />
      <BrowserRouter>
        <NonHomeHead />
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Загрузка...</div>}>
          <Routes>
            <Route path="/" element={<RootRoute />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/dashboard" element={<PasswordChangeGuard><Dashboard /></PasswordChangeGuard>} />
            <Route path="/club-residents" element={<ClubResidents />} />
            <Route path="/join" element={<Join />} />
            <Route path="/admin/*" element={<PasswordChangeGuard><Routes><Route path="view-participant/:userId" element={<AdminViewParticipant />} /><Route path="*" element={<NotFound />} /></Routes></PasswordChangeGuard>} />
            <Route path="/telegram" element={<TelegramApp />} />
            <Route path="/app" element={<PasswordChangeGuard><WebApp /></PasswordChangeGuard>} />
            {ResidentCheckinsPreview && <Route path="/app/preview/checkins" element={<ResidentCheckinsPreview />} />}
            {ResidentGoalPreview && <Route path="/app/preview/goal" element={<ResidentGoalPreview />} />}
            {BroadcastPushPreview && <Route path="/app/preview/broadcast-push" element={<BroadcastPushPreview />} />}
            {ClubRecurringPreview && <Route path="/app/preview/club-recurring" element={<ClubRecurringPreview />} />}
            <Route path="/change-password" element={<ChangePassword />} />
            <Route path="/app/login" element={<AppLogin />} />
            <Route path="/app/reset-password" element={<AppResetPassword />} />
            <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

