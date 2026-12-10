import { V2_CLUB_LIFE, V2_CLUB_PHOTOS, V2_CLUB_PILLARS, type V2ClubPhoto } from './v2Club';
import { useV2Reveal } from './useV2Reveal';
import { Button } from '@/components/ui/button';

const Photo = ({ photo, className }: { photo: V2ClubPhoto; className: string }) => (
  <figure className={`v2-club-photo ${className}`}>
    <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} loading="lazy" decoding="async" />
    <figcaption>{photo.caption}</figcaption>
  </figure>
);

const V2Club = ({ onOpenClubIntro }: { onOpenClubIntro: (trigger: HTMLButtonElement) => void }) => {
  const root = useV2Reveal<HTMLElement>();

  return (
    <section id="club" ref={root} className="v2-club" aria-labelledby="v2-club-title">
      <div className="v2-container">
        <header className="v2-club-head">
          <p className="v2-eyebrow">Закрытый мужской клуб</p>
          <h2 id="v2-club-title" className="v2-display v2-club-title">
            <span>60 дней заканчиваются<span className="v2-dot">.</span></span>
            <span>КЭМП — нет<span className="v2-dot">.</span></span>
          </h2>
          <p className="v2-lead v2-club-lead">
            Интенсив помогает заложить фундамент. В&nbsp;клубе ты продолжаешь развиваться среди
            мужчин, с&nbsp;которыми прошёл испытания и&nbsp;разделяешь общие ценности.
          </p>
        </header>

        <div className="v2-club-stage" data-reveal>
          <Photo photo={V2_CLUB_PHOTOS.outing} className="v2-club-photo--main" />
          <p className="v2-display v2-club-thesis">
            Главная ценность КЭМП&nbsp;— люди, которые остаются рядом после интенсива<span className="v2-dot">.</span>
          </p>
        </div>

        <ol className="v2-club-pillars" aria-label="Три основы клуба">
          {V2_CLUB_PILLARS.map(({ num, name, title, text, elements, photo }) => (
            <li key={num} className="v2-club-pillar" data-reveal>
              <div className="v2-club-pillar-mark">
                <span className="v2-club-pillar-num" aria-hidden="true">{num}</span>
                <span className="v2-club-pillar-name">{name}</span>
              </div>
              <h3 className="v2-display v2-club-pillar-title">{title}</h3>
              <div className="v2-club-pillar-body">
                {text.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                {elements && (
                  <div className="v2-club-elements">
                    <p>Возможные элементы клубной системы</p>
                    <ul>
                      {elements.map((item) => <li key={item}>{item}</li>)}
                    </ul>
                  </div>
                )}
                {photo && <Photo photo={photo} className="v2-club-photo--inline" />}
              </div>
            </li>
          ))}
        </ol>

        <div className="v2-club-life" data-reveal>
          <Photo photo={V2_CLUB_PHOTOS.forestTeam} className="v2-club-photo--life" />
          <div className="v2-club-life-body">
            <p className="v2-eyebrow">После интенсива</p>
            <h3 className="v2-display v2-club-life-title">
              Жизнь клуба продолжается<span className="v2-dot">.</span>
            </h3>
            <ol className="v2-club-life-list">
              {V2_CLUB_LIFE.map((item, i) => (
                <li key={item}>
                  <span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  {item}
                </li>
              ))}
            </ol>
            <p className="v2-club-hint">Это направления клубной жизни, а не расписание.</p>
          </div>
        </div>

        <div className="v2-club-cta" data-reveal>
          <Button type="button" className="v2-btn v2-btn-primary" onClick={event => onOpenClubIntro(event.currentTarget)} aria-haspopup="dialog">Хочу познакомиться с КЭМП</Button>
        </div>
      </div>
    </section>
  );
};

export default V2Club;