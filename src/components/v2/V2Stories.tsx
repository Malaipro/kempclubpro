import { useRef, useState } from 'react';
import { V2_STORIES } from './v2Stories';
import { useV2Reveal } from './useV2Reveal';

// Истории участников: один проигрыватель и выбор ролика. Видео грузится только после нажатия.
const V2Stories = () => {
  const root = useV2Reveal<HTMLElement>();
  const video = useRef<HTMLVideoElement>(null);
  const [currentId, setCurrentId] = useState(V2_STORIES[0].id);
  // Состояние относится к конкретному ролику: при выборе другого оно сбрасывается само.
  const [started, setStarted] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  const current = V2_STORIES.find(({ id }) => id === currentId) ?? V2_STORIES[0];
  const isStarted = started === current.id;
  const isFailed = failed === current.id;

  const play = () => {
    setStarted(current.id);
    video.current?.play().catch(() => setFailed(current.id));
  };

  return (
    <section id="stories" ref={root} className="v2-stories" aria-labelledby="v2-stories-title">
      <div className="v2-container">
        <header className="v2-stories-head">
          <p className="v2-eyebrow">Истории участников</p>
          <h2 id="v2-stories-title" className="v2-display v2-stories-title">
            <span>Не мы рассказываем о&nbsp;КЭМП<span className="v2-dot">.</span></span>
            <span>Они<span className="v2-dot">.</span></span>
          </h2>
          <p className="v2-lead v2-stories-lead">Реальные участники делятся своим опытом.</p>
        </header>

        <div className="v2-stories-grid" data-reveal>
          <figure className="v2-stories-player">
            <div className="v2-stories-frame">
              {/* key пересоздаёт проигрыватель при выборе другого ролика: прежний останавливается и перестаёт грузиться */}
              <video
                key={current.id}
                ref={video}
                src={current.videoSrc}
                poster={current.poster}
                preload="none"
                controls
                playsInline
                aria-label={`Видеоотзыв: ${current.name}`}
                onPlay={() => setStarted(current.id)}
                onError={() => setFailed(current.id)}
                // Формат без поддержки в браузере может дать звук без картинки и без события ошибки.
                onLoadedMetadata={(event) => { if (!event.currentTarget.videoWidth) setFailed(current.id); }}
              />
              {!isStarted && !isFailed && (
                <button type="button" className="v2-stories-play" onClick={play}>
                  <span className="v2-stories-play-icon" aria-hidden="true" />
                  <span>Смотреть историю</span>
                </button>
              )}
              {isFailed && (
                <p className="v2-stories-error" role="status">
                  Этот ролик не удалось показать в вашем браузере.
                </p>
              )}
            </div>
            <figcaption>
              <span className="v2-display v2-stories-name">{current.name}</span>
              <span className="v2-stories-role">{current.role}</span>
            </figcaption>
          </figure>

          <ul className="v2-stories-list" aria-label="Выбор участника">
            {V2_STORIES.map(({ id, name, role, poster }, i) => {
              const selected = id === current.id;
              return (
                <li key={id} className={selected ? 'is-current' : undefined}>
                  <button
                    type="button"
                    className="v2-stories-tile"
                    aria-pressed={selected}
                    onClick={() => setCurrentId(id)}
                  >
                    {poster && <img src={poster} alt="" loading="lazy" decoding="async" />}
                    <span className="v2-stories-tile-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                    <span className="v2-stories-tile-text">
                      <span className="v2-display v2-stories-tile-name">{name}</span>
                      <span className="v2-stories-role">{role}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
};

export default V2Stories;