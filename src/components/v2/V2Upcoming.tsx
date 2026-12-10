import { V2_SECTIONS } from './v2Sections';
import V2SectionLink from './V2SectionLink';

// Оглавление страницы на телефоне и планшете. Готовые разделы — ссылки, остальные — подписи.
const V2Upcoming = () => (
  <nav className="v2-upcoming" aria-label="Разделы сайта">
    <div className="v2-container">
      <p className="v2-upcoming-title">Дальше на сайте</p>
      <ol>
        {V2_SECTIONS.map(({ title, id }, i) => (
          <li key={title} aria-disabled={id ? undefined : true}>
            <span className="v2-upcoming-num">{String(i + 1).padStart(2, '0')}</span>
            {id ? (
              <V2SectionLink id={id}>{title}</V2SectionLink>
            ) : (
              <span>{title} <span className="v2-soon-inline">скоро</span></span>
            )}
          </li>
        ))}
      </ol>
    </div>
  </nav>
);

export default V2Upcoming;