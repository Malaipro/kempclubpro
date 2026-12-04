import React, { useCallback, useEffect, useState } from 'react';
import { eventIdFromAppLink, safeAppReturnLink } from './appLinks';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import {
  LogOut, Loader2, MessageCircle, Salad, Activity, Flame, ClipboardList,
  Trophy, ShoppingBag, Target, ScrollText, NotebookPen, Pyramid,
  History, Briefcase, Users, Flag, Calendar,
} from 'lucide-react';
import { AppApiProvider, useAppApi } from '@/components/app-shared/apiAdapter';
import { WebHomeView, WebHomeTile } from './WebHomeView';
import { WebBottomNav } from './WebBottomNav';
import { SectionErrorBoundary } from './SectionErrorBoundary';
import { WebScheduleView } from './WebScheduleView';
import { WebActivitiesView } from './WebActivitiesView';
import { WebResidentStatisticsView } from './WebResidentStatisticsView';
import { WebAsceticsView } from './WebAsceticsView';
import { WebHomeworkView } from './WebHomeworkView';
import { WebNutritionView } from './WebNutritionView';
import { WebProfileView, WebPyramidView, WebRatingView, WebRulesView } from './WebProgressViews';
import { WebChallengesView, WebJournalView, WebShopView } from './WebEngagementViews';
import { WebCheckpointView, WebMastermindView } from './WebGrowthViews';
import type { Section as TgSection } from '@/components/telegram-app/TelegramAppShell';
import { WebChatView } from './WebChatView';
import { WebHistoryView, WebResidentRatingView } from './WebResidentViews';
import { WebCodexView, CodexAcceptModal } from './WebCodexView';
import { WebPushPrompt } from './WebPushControls';
import { NotificationBell } from './NotificationBell';
import { ResidentDashboardCards } from './ResidentDashboardCards';

export type Section = TgSection | 'chat' | 'history' | 'codex';

type Tile = { section: Section; label: string; icon: React.ReactNode };

const RESIDENT_TILES: Tile[] = [
  { section: 'schedule', label: 'Расписание', icon: <Calendar className="h-5 w-5" /> },
  { section: 'activities', label: 'Моя статистика', icon: <Activity className="h-5 w-5" /> },
  { section: 'rating', label: 'Рейтинг', icon: <Trophy className="h-5 w-5" /> },
  { section: 'challenges', label: 'Челленджи', icon: <Target className="h-5 w-5" /> },
  { section: 'shop', label: 'Магазин', icon: <ShoppingBag className="h-5 w-5" /> },
  { section: 'history', label: 'История', icon: <History className="h-5 w-5" /> },
  { section: 'mastermind_business', label: 'Мастермайнд: бизнес', icon: <Briefcase className="h-5 w-5" /> },
  { section: 'mastermind_personal', label: 'Мастермайнд: личное', icon: <Users className="h-5 w-5" /> },
  { section: 'chat', label: 'Чат', icon: <MessageCircle className="h-5 w-5" /> },
  { section: 'codex', label: 'Кодекс КЭМП', icon: <ScrollText className="h-5 w-5" /> },
];

const INTENSIVE_TILES: Tile[] = [
  { section: 'chat', label: 'Чат', icon: <MessageCircle className="h-5 w-5" /> },
  { section: 'nutrition', label: 'Нутрициолог', icon: <Salad className="h-5 w-5" /> },
  { section: 'activities', label: 'Отметки', icon: <Activity className="h-5 w-5" /> },
  { section: 'ascetics', label: 'Аскезы', icon: <Flame className="h-5 w-5" /> },
  { section: 'homework', label: 'ДЗ', icon: <ClipboardList className="h-5 w-5" /> },
  { section: 'rating', label: 'Рейтинг', icon: <Trophy className="h-5 w-5" /> },
  { section: 'shop', label: 'Магазин', icon: <ShoppingBag className="h-5 w-5" /> },
  { section: 'challenges', label: 'Челленджи', icon: <Target className="h-5 w-5" /> },
  { section: 'checkpoint', label: 'Точка А/Б', icon: <Flag className="h-5 w-5" /> },
  { section: 'rules', label: 'Правила', icon: <ScrollText className="h-5 w-5" /> },
  { section: 'journal', label: 'Ежедневник', icon: <NotebookPen className="h-5 w-5" /> },
  { section: 'pyramid', label: 'Пирамида КЭМП', icon: <Pyramid className="h-5 w-5" /> },
];

import type { ParticipantFullState } from '@/services/participantService';

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ok'; data: ParticipantFullState };

const SOON_SECTIONS: Section[] = [
  'captain',
];

const WebAppInner: React.FC<{ account: string }> = ({ account }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { callApi } = useAppApi();
  const [state, setState] = useState<State>({ status: 'loading' });
  const [activeSection, setActiveSection] = useState<Section>('home');
  const [focusEventId, setFocusEventId] = useState<string | null>(null);
  useEffect(() => {
    try {
      const link = safeAppReturnLink(`/app${location.search}`);
      setActiveSection((new URL(link, window.location.origin).searchParams.get('section') ?? 'home') as Section);
      setFocusEventId(eventIdFromAppLink(link));
    } catch { setActiveSection('home'); setFocusEventId(null); }
  }, [location.search]);

  const load = useCallback(() => {
    setState({ status: 'loading' });
    callApi<ParticipantFullState>('get_state')
      .then((data) => {
        if (!data || data.found === false) {
          setState({ status: 'error', message: 'Профиль участника не найден' });
          return;
        }
        setState({ status: 'ok', data });
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : 'Ошибка загрузки';
        setState({ status: 'error', message: msg });
      });
  }, [callApi]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/app/login', { replace: true });
  };

  if (state.status === 'loading') {
    return (
      <div className="web-app-theme min-h-screen flex items-center justify-center bg-background text-foreground">
        <Loader2 className="w-6 h-6 animate-spin text-kamp-primary" />
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="web-app-theme min-h-screen flex flex-col items-center justify-center gap-4 bg-background px-6 text-center text-foreground">
        <p className="text-muted-foreground">{state.message}</p>
        <div className="flex gap-3">
          <Button variant="outline" onClick={load}>Повторить</Button>
          <Button variant="ghost" onClick={handleSignOut}>Выйти</Button>
        </div>
      </div>
    );
  }

  const status = state.data.status ?? null;
  const isResident = status === 'club_resident';
  const residentAccount = isResident && state.data.approved === true ? account : null;

  return (
    <div className={`min-h-screen bg-background ${activeSection === 'home' ? 'web-home-theme text-foreground' : 'web-app-theme text-foreground'}`}>
      <div className="mx-auto max-w-lg pb-20">
        <div className="sticky top-0 z-30 flex justify-end px-3 pt-2 -mb-14 pointer-events-none"><div className="pointer-events-auto rounded-full bg-background/70 backdrop-blur"><NotificationBell /></div></div>
        <SectionErrorBoundary key={activeSection} onHome={() => setActiveSection('home')}>
          {activeSection === 'home' ? (
            <WebHomeView
              data={state.data}
              onProfile={() => setActiveSection('profile')}
              onCoins={() => setActiveSection('shop')}
              onPoints={() => setActiveSection('rating')}
              hideLegacyProgress={residentAccount !== null}
              goalSlot={residentAccount ? <ResidentDashboardCards account={residentAccount} onNavigate={setActiveSection} /> : undefined}
              tiles={
                    (isResident ? RESIDENT_TILES : INTENSIVE_TILES).map((t) => (
                      <WebHomeTile
                        key={t.section}
                        section={t.section}
                        icon={t.icon}
                        label={t.label}
                        onClick={() => setActiveSection(t.section)}
                      />
                    ))
              }
            />
          ) : activeSection === 'chat' ? (
            <WebChatView status={status} />
          ) : activeSection === 'codex' ? (
            <WebCodexView />
          ) : activeSection === 'history' ? (
            <WebHistoryView />
          ) : activeSection === 'nutrition' ? (
            <WebNutritionView />
          ) : activeSection === 'rating' && isResident ? (
            <WebResidentRatingView account={account} />
          ) : activeSection === 'schedule' ? (
            <WebScheduleView status={status} focusEventId={focusEventId} account={account} resident={residentAccount !== null} />
          ) : activeSection === 'activities' ? (
            isResident ? (residentAccount ? <WebResidentStatisticsView account={residentAccount} onNavigate={setActiveSection} /> : <p className="p-6 text-muted-foreground">Статистика станет доступна после подтверждения основателем.</p>) : <WebActivitiesView />
          ) : activeSection === 'ascetics' ? (
            <WebAsceticsView />
          ) : activeSection === 'homework' ? (
            <WebHomeworkView />
          ) : activeSection === 'rating' ? (
            <WebRatingView />
          ) : activeSection === 'profile' ? (
            <WebProfileView />
          ) : activeSection === 'journal' ? (
            <WebJournalView />
          ) : activeSection === 'shop' ? (
            <WebShopView showResidentRewardRules={residentAccount !== null} />
          ) : activeSection === 'challenges' ? (
            <WebChallengesView />
          ) : activeSection === 'mastermind_personal' ? (
            <WebMastermindView groupId="c7f38e3a-796b-40be-9062-7e65e574988f" groupName="Личная эффективность" />
          ) : activeSection === 'mastermind_business' ? (
            <WebMastermindView groupId="d387a138-c3d0-4711-b41c-6ccb76efd901" groupName="Система в бизнесе" />
          ) : activeSection === 'pyramid' ? (
            <WebPyramidView />
          ) : activeSection === 'rules' ? (
            <WebRulesView />
          ) : activeSection === 'checkpoint' ? (
            <WebCheckpointView />
          ) : (
            <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center">
              <p className="text-muted-foreground text-sm">
                Раздел появится в веб-версии на следующем этапе.
              </p>
              <Button variant="outline" onClick={() => setActiveSection('home')}>
                На главную
              </Button>
            </div>
          )}
        </SectionErrorBoundary>

        <div className="px-4 pb-6 pt-2">
          <Button variant="ghost" className="w-full gap-2 text-muted-foreground" onClick={handleSignOut}>
            <LogOut className="w-4 h-4" />
            Выйти
          </Button>
        </div>
      </div>

      {isResident && <CodexAcceptModal />}
      <div className="web-app-theme"><WebPushPrompt /></div>
      <WebBottomNav
        active={activeSection}
        onNavigate={(s) => setActiveSection(s)}
        status={status}
      />
    </div>
  );
};

export const WebAppShell: React.FC<{ account: string }> = ({ account }) => (
  <AppApiProvider environment="web">
    <WebAppInner account={account} />
  </AppApiProvider>
);
