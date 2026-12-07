import { useEffect, useRef, type MouseEvent } from 'react';
import heroPhoto from '@/assets/gallery/kamp-12.jpg';
import './Hero.css';

export const Hero = () => {
  const stopWaiting = useRef<(() => void) | null>(null);

  useEffect(() => () => stopWaiting.current?.(), []);

  function followSection(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    event.stopPropagation();
    stopWaiting.current?.();

    function scrollWhenReady() {
      const section = document.getElementById(id);
      if (!section) return false;

      // Native fragment navigation updates history and the starting point for keyboard navigation.
      if (window.location.hash === '#' + id) {
        section.scrollIntoView();
      } else {
        window.location.hash = id;
      }
      return true;
    }

    if (scrollWhenReady()) return;

    // Both destinations are mounted by the existing lazy sections of the landing page.
    const observer = new MutationObserver(() => {
      if (scrollWhenReady()) stop();
    });

    function stop() {
      observer.disconnect();
      window.clearTimeout(timeout);
      stopWaiting.current = null;
    }

    const timeout = window.setTimeout(stop, 5000);
    stopWaiting.current = stop;
    observer.observe(document.querySelector('main') ?? document.body, { childList: true, subtree: true });
  }

  return (
    <section className="kemp-home-hero" aria-labelledby="kemp-home-hero-title">
      <div className="kemp-home-hero__grid">
        <div className="kemp-home-hero__copy">
          <p className="kemp-home-hero__eyebrow">КЭМП · Клуб Эффективного Мужского Прогресса</p>
          <h1 id="kemp-home-hero-title">
            <span>МЕНЯЕШЬ СЕБЯ<b>.</b></span>{' '}
            <span>МЕНЯЕТСЯ УРОВЕНЬ ТВОЕЙ ЖИЗНИ</span>
          </h1>
          <p className="kemp-home-hero__subtitle">
            Мужское окружение. Дисциплина. Характер. Физическое и ментальное развитие.
          </p>
          <p className="kemp-home-hero__lead">
            60-дневный интенсив — начало пути в закрытый мужской клуб.
          </p>

          <div className="kemp-home-hero__actions">
            <a href="#trial" onClick={event => followSection(event, 'trial')}>
              Записаться на бесплатную тренировку
            </a>
            <a
              href="#contact-form"
              onClick={event => followSection(event, document.getElementById('club') ? 'club' : 'contact-form')}
            >
              Познакомиться с клубом
            </a>
          </div>

          <dl className="kemp-home-hero__facts">
            <div><dt>Город</dt><dd>Казань</dd></div>
            <div><dt>Формат</dt><dd>Мужской клуб непрерывного развития</dd></div>
            <div><dt>Следующий уровень</dt><dd>Закрытый мужской клуб после интенсива</dd></div>
          </dl>

          <div className="kemp-home-hero__nomination">
            <span>Номинант премии</span>
            <img src="/lovable-uploads/russia-opportunities-logo.svg" alt="Россия — страна возможностей" />
          </div>
        </div>

        <figure className="kemp-home-hero__photo">
          <img
            src={heroPhoto}
            alt="Участники клуба КЭМП в зале единоборств в Казани после тренировки"
            width={1600}
            height={1200}
            decoding="async"
            {...{ fetchpriority: 'high' }}
          />
          <figcaption>Тренировка клуба · Казань</figcaption>
        </figure>
      </div>
    </section>
  );
};
