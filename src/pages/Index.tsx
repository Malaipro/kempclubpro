
import React, { useEffect, useState, Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { promoGoal, type PromoChoice } from '@/lib/promo';
import { PromoHome } from '@/components/promo/PromoHome';
import { Layout } from '@/components/Layout';
import { HOME_TITLE } from '@/lib/homeSeo';
import { Hero } from '@/components/Hero';
import { AboutUs } from '@/components/AboutUs';
import { Program } from '@/components/Program';
import { ClosedClub } from '@/components/ClosedClub';
import { PersonalCoachingCTA } from '@/components/PersonalCoachingCTA';
import { DevelopmentJourney } from '@/components/DevelopmentJourney';
const AppPromo = lazy(() => import('@/components/AppPromo').then(m => ({ default: m.AppPromo })));
import { Button } from '@/components/ui/button';
import { User } from 'lucide-react';

// Below-the-fold sections are code-split to keep the initial bundle small
const Trainers = lazy(() => import('@/components/Trainers').then(m => ({ default: m.Trainers })));
const FounderInterview = lazy(() => import('@/components/FounderInterview').then(m => ({ default: m.FounderInterview })));
const Achievements = lazy(() => import('@/components/achievements').then(m => ({ default: m.Achievements })));
const Testimonials = lazy(() => import('@/components/Testimonials').then(m => ({ default: m.Testimonials })));
const PhotoGallery = lazy(() => import('@/components/PhotoGallery').then(m => ({ default: m.PhotoGallery })));
const ContactForm = lazy(() => import('@/components/ContactForm').then(m => ({ default: m.ContactForm })));
const TrialTrainingCTA = lazy(() => import('@/components/TrialTrainingCTA').then(m => ({ default: m.TrialTrainingCTA })));

const SectionFallback = () => <div className="min-h-[200px]" aria-hidden="true" />;

const Index = () => {
  const [promo, setPromo] = useState<PromoChoice>();
  const [applicationSaved, setApplicationSaved] = useState(false);

  const openPromoForm = (choice: PromoChoice) => {
    setPromo(choice);
    const anchor = choice.kind === 'trial_training' ? 'trial' : 'contact-form';
    if (location.hash === '#' + anchor) document.getElementById(anchor)?.scrollIntoView({ block: 'start' });
    else location.hash = anchor;
  };

  const onApplicationSaved = (choice?: PromoChoice, fresh = true) => {
    setApplicationSaved(true);
    try { sessionStorage.setItem('kemp-application-saved', '1'); } catch { /* current render still suppresses promo */ }
    if (choice?.view_id && fresh) promoGoal('promo_lead_success');
  };

  useEffect(() => {
    // SSR и первый клиентский render совпадают; сохранённое состояние применяем после hydration.
    React.startTransition(() => {
      try { setApplicationSaved(sessionStorage.getItem('kemp-application-saved') === '1'); }
      catch { /* storage may be unavailable */ }
    });

    // Метаданные главной задаёт index.html; здесь только возвращаем заголовок после других страниц.
    document.title = HOME_TITLE;

    let timer: number | undefined;

    const scrollToAnchor = (waitForMountOnly = false) => {
      window.clearInterval(timer);
      const id = window.location.hash.slice(1);
      if (!['about', 'club', 'trial', 'contact-form'].includes(id)) return;

      const section = document.getElementById(id);
      if (section) {
        if (!waitForMountOnly) section.scrollIntoView({ block: 'start' });
        return;
      }

      // The form sections may not exist when the browser first handles the fragment.
      let attempts = 0;
      timer = window.setInterval(() => {
        const target = document.getElementById(id);
        if (target) {
          window.clearInterval(timer);
          target.scrollIntoView({ block: 'start' });
        } else if (++attempts > 50) {
          window.clearInterval(timer);
        }
      }, 100);
    };

    const onHashChange = () => scrollToAnchor(true);
    scrollToAnchor();
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.clearInterval(timer);
    };
  }, []);

  return (
    <Layout>
      <Hero />
      <PromoHome finished={applicationSaved} onChoose={openPromoForm} />
      <AboutUs />
      <DevelopmentJourney />
      <Program />
      <ClosedClub />
      <Suspense fallback={<SectionFallback />}>
        <TrialTrainingCTA promo={promo?.kind === 'trial_training' ? promo : undefined} onSaved={onApplicationSaved} />
        <Trainers />
        <FounderInterview />
        <PersonalCoachingCTA />
        <PhotoGallery />
        <AppPromo />
        <Testimonials />
        <Achievements />
        <ContactForm promo={promo?.kind === 'club_intro' ? promo : undefined} onSaved={onApplicationSaved} />
      </Suspense>
      
      {/* Fixed Personal Cabinet Button */}
      <div className="fixed bottom-6 right-6 z-50">
        <Link to="/dashboard">
          <Button 
            size="lg"
            className="bg-kamp-accent hover:bg-kamp-accent/90 text-black font-bold shadow-lg hover:shadow-xl transition-all duration-300 rounded-full px-6 py-3"
          >
            <User className="w-5 h-5 mr-2" />
            Личный кабинет
          </Button>
        </Link>
      </div>
    </Layout>
  );
};

export default Index;
