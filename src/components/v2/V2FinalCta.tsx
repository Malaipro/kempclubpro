import { Button } from '@/components/ui/button';
import { useV2Reveal } from './useV2Reveal';

type OpenLead = (trigger: HTMLButtonElement) => void;

// Завершающий блок /v2. Кнопки открывают существующие демонстрационные формы — без отправки данных.
const V2FinalCta = ({ onOpenTrial, onOpenClubIntro }: { onOpenTrial: OpenLead; onOpenClubIntro: OpenLead }) => {
  const root = useV2Reveal<HTMLElement>();

  return (
    <section id="start" ref={root} className="v2-final" aria-labelledby="v2-final-title">
      <div className="v2-container v2-final-grid">
        <div className="v2-final-head" data-reveal>
          <p className="v2-eyebrow">Первый шаг</p>
          <h2 id="v2-final-title" className="v2-display v2-final-title">
            <span className="v2-final-num">60 дней</span>{' '}
            <span>могут стать началом</span>{' '}
            <span>больших перемен<span className="v2-dot">.</span></span>
          </h2>
        </div>

        <div className="v2-final-side" data-reveal>
          <p className="v2-final-lead">
            Не нужно быть подготовленным, чтобы сделать первый шаг. Начни с&nbsp;тренировки или
            знакомства с&nbsp;клубом.
          </p>
          <div className="v2-final-actions">
            <Button type="button" className="v2-btn v2-btn-primary" onClick={event => onOpenTrial(event.currentTarget)} aria-haspopup="dialog">
              Записаться на бесплатную тренировку
            </Button>
            <Button type="button" className="v2-btn v2-btn-secondary" onClick={event => onOpenClubIntro(event.currentTarget)} aria-haspopup="dialog">
              Познакомиться с клубом
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default V2FinalCta;