import { useEffect, useRef } from 'react';
import { V2_PATH, V2_PROGRAM } from './v2Program';

// Программа 60-дневного интенсива: шесть направлений и путь участника. Только показ, без запросов.
const V2Program = () => {
  const root = useRef<HTMLElement>(null);

  // Лёгкое появление блоков при прокрутке. Без поддержки или при «уменьшении движения» всё видно сразу.
  useEffect(() => {
    const section = root.current;
    if (!section || !('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    section.classList.add('v2-reveal-ready');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    section.querySelectorAll('[data-reveal]').forEach((item) => observer.observe(item));
    return () => {
      observer.disconnect();
      section.classList.remove('v2-reveal-ready');
    };
  }, []);

  return (
    <section id="program" ref={root} className="v2-program" aria-labelledby="v2-program-title">
      <div className="v2-container">
        <header className="v2-program-head">
          <p className="v2-eyebrow">Программа интенсива</p>
          <h2 id="v2-program-title" className="v2-display v2-section-title">
            <span>60 дней<span className="v2-dot">.</span></span>
            <span>Не только спорт<span className="v2-dot">.</span></span>
          </h2>
          <p className="v2-lead v2-program-lead">
            Единоборства, работа над собой, новые навыки и мужское окружение. Программа,
            в&nbsp;которой развитие становится частью повседневной жизни.
          </p>
        </header>

        <div className="v2-prog-grid">
          {V2_PROGRAM.map(({ num, title, text, layout, schedule, points, accent, photo }) => (
            <article key={num} className={`v2-prog-item v2-prog-item--${layout}`} data-reveal>
              {photo && (
                <figure className="v2-prog-photo">
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    width={photo.width}
                    height={photo.height}
                    loading="lazy"
                    decoding="async"
                  />
                  <figcaption>{photo.caption}</figcaption>
                </figure>
              )}
              <div className="v2-prog-body">
                <p className="v2-prog-num" aria-hidden="true">{num}</p>
                <h3 className="v2-display v2-prog-title">{title}</h3>
                <p className="v2-prog-text">{text}</p>
                {schedule && (
                  <dl className="v2-prog-schedule">
                    {schedule.map(({ day, what }) => (
                      <div key={day}>
                        <dt>{day}</dt>
                        <dd>{what}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {points && (
                  <ul className="v2-prog-points">
                    {points.map((point) => <li key={point}>{point}</li>)}
                  </ul>
                )}
                {accent && <p className="v2-prog-accent">{accent}</p>}
              </div>
            </article>
          ))}
        </div>

        <div className="v2-path" data-reveal>
          <div className="v2-path-head">
            <p className="v2-eyebrow">Путь участника</p>
            <h3 className="v2-display v2-path-title">
              Интенсив — начало пути<span className="v2-dot">.</span>
            </h3>
            <p className="v2-lead">
              После него развитие продолжается в&nbsp;закрытом мужском клубе КЭМП.
            </p>
          </div>
          <ol className="v2-path-steps">
            {V2_PATH.map(({ title, note }, i) => (
              <li key={title}>
                <span className="v2-path-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <span className="v2-display v2-path-step">{title}</span>
                <span className="v2-path-note">{note}</span>
              </li>
            ))}
          </ol>
          <p className="v2-path-hint">Это схема пути участника, а не календарное расписание.</p>
        </div>
      </div>
    </section>
  );
};

export default V2Program;