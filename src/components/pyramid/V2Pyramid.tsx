import { useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { V2_PYRAMID_LEVELS, v2PyramidGeometry } from './v2PyramidLevels';
import './Pyramid.css';

const TOTAL = V2_PYRAMID_LEVELS.length;
const GEOMETRY = v2PyramidGeometry();
const CHAR = 0.74; // средняя ширина заглавной буквы Montserrat 800, в долях кегля

// Кегль подписи: вписать в ширину и высоту передней грани яруса.
const fontSize = (text: string, width: number, height: number, heightShare: number) =>
  Math.min(height * heightShare, (width * 0.86) / (text.length * CHAR));

// Объёмная интерактивная Пирамида КЭМП. Только локальное состояние: без запросов и записи данных.
const V2Pyramid = () => {
  const [pinned, setPinned] = useState(0); // по умолчанию основание — «Окружение»
  const [preview, setPreview] = useState<number | null>(null); // временный показ при наведении
  const tabs = useRef<Array<SVGGElement | null>>([]);
  const active = preview ?? pinned;
  const level = V2_PYRAMID_LEVELS[active];
  const below = active > 0 ? V2_PYRAMID_LEVELS[active - 1].title : null;
  const above = active < TOTAL - 1 ? V2_PYRAMID_LEVELS[active + 1].title : null;

  const onKeyDown = (index: number) => (event: KeyboardEvent<SVGGElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setPreview(null);
      setPinned(index);
      return;
    }
    const next =
      event.key === 'ArrowUp' ? Math.min(pinned + 1, TOTAL - 1)
      : event.key === 'ArrowDown' ? Math.max(pinned - 1, 0)
      : event.key === 'Home' ? 0
      : event.key === 'End' ? TOTAL - 1
      : null;
    if (next === null) return;
    event.preventDefault();
    setPreview(null);
    setPinned(next);
    tabs.current[next]?.focus();
  };

  return (
    <section id="pyramid" className="v2-pyramid" aria-labelledby="v2-pyramid-title">
      <div className="v2-container">
        <header className="v2-pyramid-head">
          <p className="v2-eyebrow">Пирамида КЭМП</p>
          <h3 id="v2-pyramid-title" className="v2-display v2-section-title">
            <span>Меняется поведение<span className="v2-dot">.</span></span>
            <span>Меняется мужчина<span className="v2-dot">.</span></span>
          </h3>
          <p className="v2-lead v2-pyramid-lead">
            В КЭМП мы работаем не только над физической формой. Развитие начинается с окружения
            и ежедневных действий, постепенно затрагивая способности, ценности, представление
            о себе и жизненные цели.
          </p>
        </header>

        <div className="v2-pyramid-grid">
          <div className="v2-pyramid-figure">
            <div className="v2-pyr-stage">
              <svg
                className="v2-pyr-svg"
                viewBox={`0 0 ${GEOMETRY.width} ${GEOMETRY.height}`}
                role="tablist"
                aria-orientation="vertical"
                aria-label="Уровни Пирамиды КЭМП, от основания к вершине"
                onPointerLeave={() => setPreview(null)}
              >
                <defs>
                  <linearGradient id="v2-pyr-front" x1="0" y1="0" x2="0.25" y2="1">
                    <stop offset="0" stopColor="#434346" />
                    <stop offset="0.45" stopColor="#2b2b2e" />
                    <stop offset="1" stopColor="#19191b" />
                  </linearGradient>
                  <linearGradient id="v2-pyr-side" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#252527" />
                    <stop offset="0.7" stopColor="#111112" />
                    <stop offset="1" stopColor="#2a0a0a" />
                  </linearGradient>
                  <linearGradient id="v2-pyr-top" x1="0" y1="1" x2="0" y2="0">
                    <stop offset="0" stopColor="#5a5a5e" />
                    <stop offset="1" stopColor="#2c2c2f" />
                  </linearGradient>
                  <filter id="v2-pyr-blur" x="-20%" y="-200%" width="140%" height="500%">
                    <feGaussianBlur stdDeviation="7" />
                  </filter>
                  <filter id="v2-pyr-floor" x="-30%" y="-150%" width="160%" height="400%">
                    <feGaussianBlur stdDeviation="26" />
                  </filter>
                </defs>

                <polyline className="v2-pyr-floor" points={GEOMETRY.tiers[0].glow} filter="url(#v2-pyr-floor)" />

                {V2_PYRAMID_LEVELS.map((item, index) => {
                  const tier = GEOMETRY.tiers[index];
                  const { label } = tier;
                  const apex = index === TOTAL - 1;
                  const words = item.title.split(' ');
                  const lines = words.length > 1 ? [words[0], words.slice(1).join(' ')] : null;
                  const longest = lines ? (lines[0].length > lines[1].length ? lines[0] : lines[1]) : '';
                  const single = fontSize(item.title, label.width, label.height, apex ? 0.22 : 0.34);
                  const double = lines ? fontSize(longest, label.width, label.height, 0.3) : 0;
                  return (
                    <g
                      key={item.id}
                      ref={(node) => { tabs.current[index] = node; }}
                      role="tab"
                      id={`v2-pyramid-tab-${item.id}`}
                      aria-label={item.title}
                      aria-selected={index === pinned}
                      aria-controls="v2-pyramid-panel"
                      tabIndex={index === pinned ? 0 : -1}
                      data-active={index === active}
                      data-pinned={index === pinned}
                      className="v2-pyr-tier"
                      style={{
                        '--v2-pull-x': `${tier.pull.dx}px`,
                        '--v2-pull-y': `${tier.pull.dy}px`,
                        transformOrigin: `${label.x}px ${label.y}px`,
                      } as CSSProperties}
                      onClick={() => { setPreview(null); setPinned(index); }}
                      onPointerEnter={(event) => { if (event.pointerType === 'mouse') setPreview(index); }}
                      onKeyDown={onKeyDown(index)}
                    >
                      <polyline className="v2-pyr-glow" points={tier.glow} filter="url(#v2-pyr-blur)" />
                      <polyline className="v2-pyr-hotline" points={tier.glow} />
                      <polygon className="v2-pyr-top" points={tier.top} />
                      <polygon className="v2-pyr-side" points={tier.side} />
                      <polygon className="v2-pyr-front" points={tier.front} />
                      <polygon className="v2-pyr-lift" points={tier.outline} />
                      <polyline className="v2-pyr-edge" points={tier.edge} />
                      <polyline className="v2-pyr-edge v2-pyr-edge-corner" points={tier.corner} />
                      <polygon className="v2-pyr-contour" points={tier.outline} />
                      <polygon className="v2-pyr-focus" points={tier.outline} />
                      <g
                        aria-hidden="true"
                        className="v2-pyr-label"
                        transform={`matrix(${label.ux} ${label.uy} 0 1 ${label.x} ${label.y})`}
                      >
                        <text className={lines ? 'v2-pyr-wide' : undefined} fontSize={single}>{item.title}</text>
                        {lines && (
                          <text className="v2-pyr-narrow" fontSize={double}>
                            <tspan x="0" dy="-0.58em">{lines[0]}</tspan>
                            <tspan x="0" dy="1.16em">{lines[1]}</tspan>
                          </text>
                        )}
                      </g>
                    </g>
                  );
                })}
              </svg>
              <div className="v2-pyr-grain" aria-hidden="true" />
            </div>
            <p className="v2-pyramid-hint">
              <span aria-hidden="true">↑</span> От основания к вершине: каждый уровень опирается на предыдущий
            </p>
          </div>

          <div
            id="v2-pyramid-panel"
            role="tabpanel"
            aria-labelledby={`v2-pyramid-tab-${level.id}`}
            className="v2-pyramid-panel"
          >
            <div key={level.id} className="v2-pyramid-panel-body">
              <h4 className="v2-display v2-pyramid-name">
                <span className="v2-pyramid-num">{String(active + 1).padStart(2, '0')}.</span> {level.title}
              </h4>
              <p className="v2-pyramid-meaning">{level.meaning}</p>

              <div className="v2-pyramid-example">
                <p className="v2-fact-label">Пример</p>
                <p>{level.example}</p>
              </div>

              <dl className="v2-pyramid-links">
                <div>
                  <dt>Опирается на</dt>
                  <dd>{below ?? 'Основание пирамиды'}</dd>
                </div>
                <div>
                  <dt>Ведёт к</dt>
                  <dd>{above ?? 'Вершина пирамиды'}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default V2Pyramid;
