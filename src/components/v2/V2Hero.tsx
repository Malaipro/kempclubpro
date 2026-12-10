import heroPhoto from '@/assets/gallery/kamp-12.jpg';
import { Button } from '@/components/ui/button';

const V2Hero = ({ onOpenTrial, onOpenClubIntro }: { onOpenTrial: (trigger: HTMLButtonElement) => void; onOpenClubIntro: (trigger: HTMLButtonElement) => void }) => {
  return (
    <section className="v2-hero" aria-labelledby="v2-hero-title">
      <div className="v2-container v2-hero-grid">
        <div className="v2-copy">
          <p className="v2-eyebrow">КЭМП · Клуб Эффективного Мужского Прогресса</p>

          <h1 id="v2-hero-title" className="v2-display v2-title">
            <span>Меняешь себя<span className="v2-dot">.</span></span>
            <span>Меняется уровень твоей жизни<span className="v2-dot">.</span></span>
          </h1>

          <p className="v2-display v2-subtitle">
            Мужское окружение. Дисциплина. Характер. Развитие.
          </p>
          <p className="v2-lead">
            60-дневный интенсив — начало пути в&nbsp;закрытый мужской клуб
          </p>

          <div className="v2-actions">
            <Button type="button" className="v2-btn v2-btn-primary" onClick={event => onOpenTrial(event.currentTarget)} aria-haspopup="dialog">
              Записаться на бесплатную тренировку
            </Button>
            <Button type="button" className="v2-btn v2-btn-secondary" onClick={event => onOpenClubIntro(event.currentTarget)} aria-haspopup="dialog">
              Познакомиться с клубом
            </Button>
          </div>

          <ul className="v2-facts">
            <li>
              <span className="v2-fact-label">Город</span>
              <span className="v2-fact-value">Казань</span>
            </li>
            <li>
              <span className="v2-fact-label">Формат</span>
              <span className="v2-fact-value">Мужской клуб непрерывного развития</span>
            </li>
            <li>
              <span className="v2-fact-label">Следующий уровень</span>
              <span className="v2-fact-value">Закрытый мужской клуб после интенсива</span>
            </li>
          </ul>
        </div>

        <figure className="v2-photo">
          <img
            src={heroPhoto}
            alt="Участники клуба КЭМП в зале единоборств в Казани после тренировки"
            width={1600}
            height={1200}
            decoding="async"
            {...{ fetchpriority: "high" }}
          />
          <figcaption>Тренировка клуба · Казань</figcaption>
        </figure>
      </div>
    </section>
  );
};

export default V2Hero;