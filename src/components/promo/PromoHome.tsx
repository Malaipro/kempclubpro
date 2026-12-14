import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { getStoredUtm } from '@/lib/utmCapture';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { promoGoal, type PromoChoice, type PromoCTA, type PromoKind, type PromoOffer } from '@/lib/promo';
import { PromoCard } from './PromoCard';

function browserKey() {
  const key = 'kemp-promo-browser';
  try {
    const id = localStorage.getItem(key) || crypto.randomUUID();
    localStorage.setItem(key, id);
    return id;
  } catch { return null; }
}

export function PromoHome({ finished, onChoose }: { finished: boolean; onChoose: (choice: PromoChoice) => void }) {
  const { user, loading } = useAuth();
  const [shown, setShown] = useState<{ offer: PromoOffer; view: string } | null>(null);
  const displayed = useRef(false);
  const choosing = useRef(false);
  const blocked = loading || finished;
  const userId = user?.id;

  useEffect(() => {
    if (blocked || displayed.current) return;
    try { if (sessionStorage.getItem('kemp-promo-seen') === '1') return; }
    catch { /* The current page still permits only one display. */ }
    const browser = browserKey();
    if (!browser) return;
    let visit: string | undefined;
    try {
      visit = sessionStorage.getItem('kemp-promo-visit') || crypto.randomUUID();
      sessionStorage.setItem('kemp-promo-visit', visit);
    } catch { visit = undefined; }
    const utm = getStoredUtm() || {};
    let cancelled = false;
    let submitting = false;
    let offer: PromoOffer | null = null;
    let delay: number | undefined;
    let retry: number | undefined;
    let refresh: number | undefined;
    let reached = false;
    const mountedAt = Date.now();
    const busy = () => !!document.querySelector('[role="dialog"][data-state="open"], #trial form') ||
      !!document.activeElement?.closest('#contact-form form') ||
      ['#trial', '#contact-form', '#contact'].includes(location.hash);
    const show = async () => {
      if (cancelled || !offer || !reached || submitting || displayed.current) return;
      if (offer.ends_at && Date.parse(offer.ends_at) <= Date.now()) return;
      if (busy() || document.hidden) {
        retry = window.setTimeout(() => void show(), 500);
        return;
      }
      submitting = true;
      try {
        const { data } = await supabase.rpc('promo_view', { p_campaign: offer.id, p_browser: browser, p_utm: utm, p_visit: visit });
        if (!data || cancelled || busy() || document.hidden) return;
        displayed.current = true;
        try { sessionStorage.setItem('kemp-promo-seen', '1'); } catch { /* current page only */ }
        setShown({ offer, view: data });
        promoGoal('promo_view');
      } catch { /* The homepage is usable even if promo telemetry is unavailable. */ }
    };
    const onScroll = () => {
      const range = document.documentElement.scrollHeight - innerHeight;
      if (!offer || range <= 0 || Math.ceil(scrollY) / range * 100 < offer.scroll_percent || reached) return;
      reached = true;
      void show();
    };
    const load = async () => {
      try {
        const { data, error } = await supabase.rpc('promo_offer', { p_utm: utm, p_browser: browser, p_visit: visit });
        if (cancelled || error) return;
        if (!data) {
          refresh = window.setTimeout(() => void load(), 60_000);
          return;
        }
        offer = data;
        const trigger = data.trigger_mode ?? 'either';
        if (trigger === 'immediate') {
          reached = true;
          void show();
          return;
        }
        if (trigger !== 'scroll') {
          delay = window.setTimeout(() => {
            if (reached) return;
            reached = true;
            void show();
          }, Math.max(0, data.delay_seconds * 1000 - (Date.now() - mountedAt)));
        }
        if (trigger !== 'delay') {
          window.addEventListener('scroll', onScroll, { passive: true });
          onScroll();
          onScroll();
        }
      } catch { /* Configuration is optional. */ }
    };
    void load();
    return () => {
      cancelled = true;
      clearTimeout(delay);
      clearTimeout(retry);
      clearTimeout(refresh);
      window.removeEventListener('scroll', onScroll);
    };
  }, [blocked, userId]);

  useEffect(() => { setShown(null); }, [userId]);

  useEffect(() => {
    if (!shown?.offer.ends_at) return;
    const wait = Date.parse(shown.offer.ends_at) - Date.now();
    if (wait > 2147483647) return;
    const timer = window.setTimeout(() => setShown(null), Math.max(wait, 0));
    return () => clearTimeout(timer);
  }, [shown]);

  const close = () => {
    if (!shown || choosing.current) return;
    void supabase.rpc('promo_interaction', { p_view: shown.view, p_event: 'close' });
    promoGoal('promo_close');
    setShown(null);
  };

  const choose = async (cta: PromoCTA, kind: PromoKind) => {
    if (!shown || choosing.current) return;
    choosing.current = true;
    const { view } = shown;
    const request = new AbortController();
    const timer = window.setTimeout(() => request.abort(), 2500);
    let linked = false;
    try {
      const { data } = await supabase.rpc('promo_interaction', { p_view: view, p_event: 'open', p_cta: cta })
        .abortSignal(request.signal);
      linked = data === true;
    } catch { /* A failed telemetry request still opens the existing form. */ } finally {
      clearTimeout(timer);
      setShown(null);
      promoGoal(kind === 'trial_training' ? 'promo_trial_click' : 'promo_club_intro_click');
      promoGoal('promo_form_open');
      onChoose({ kind, cta, view_id: linked ? view : '' });
    }
  };

  return shown && !blocked ? (
    <Dialog open onOpenChange={open => { if (!open) close(); }}>
      <DialogContent aria-describedby={undefined} className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-xl overflow-y-auto border-white/15 bg-[#151515] p-0 text-white">
        <DialogTitle className="sr-only">Предложение КЭМП</DialogTitle>
        <PromoCard offer={shown.offer} choose={choose} headingId="kemp-promo-title" />
      </DialogContent>
    </Dialog>
  ) : null;
}
