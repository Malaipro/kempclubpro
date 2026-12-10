import { useRef, useState } from 'react';
import V2Header from '@/components/v2/V2Header';
import V2Hero from '@/components/v2/V2Hero';
import V2Pyramid from '@/components/v2/V2Pyramid';
import V2Program from '@/components/v2/V2Program';
import V2Club from '@/components/v2/V2Club';
import V2Stories from '@/components/v2/V2Stories';
import V2Faq from '@/components/v2/V2Faq';
import V2FinalCta from '@/components/v2/V2FinalCta';
import V2Footer from '@/components/v2/V2Footer';
import V2Upcoming from '@/components/v2/V2Upcoming';
import V2LeadModal from '@/components/v2/V2LeadModal';
import V2Seo from '@/components/v2/V2Seo';
import type { V2LeadIntent } from '@/components/v2/v2LeadTypes';
import '@/components/v2/v2-theme.css';

// Новый сайт КЭМП 2.0. Изолирован: без Supabase, авторизации и отправки заявок.
const V2Landing = () => {
  const [leadIntent, setLeadIntent] = useState<V2LeadIntent | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const openLead = (intent: V2LeadIntent, source: HTMLButtonElement) => {
    trigger.current = source;
    setLeadIntent(intent);
  };
  return (
    <div className="v2-site-theme">
      <V2Seo />
      <V2Header />
      <main>
        <V2Hero onOpenTrial={source => openLead('trial_training', source)} onOpenClubIntro={source => openLead('club_intro', source)} />
        <V2Upcoming />
        <V2Pyramid />
        <V2Program />
        <V2Club onOpenClubIntro={source => openLead('club_intro', source)} />
        <V2Stories />
        <V2Faq />
        <V2FinalCta onOpenTrial={source => openLead('trial_training', source)} onOpenClubIntro={source => openLead('club_intro', source)} />
      </main>
      <V2Footer />
      {leadIntent && <V2LeadModal intent={leadIntent} onClose={() => setLeadIntent(null)} returnFocus={trigger.current} />}
    </div>
  );
};

export default V2Landing;