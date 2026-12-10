import { V2_SECTIONS } from './v2Sections';
import V2SectionLink from './V2SectionLink';

const V2Header = () => (
  <header className="v2-header">
    <div className="v2-container v2-header-inner">
      <div className="v2-brand">
        <img
          src="/lovable-uploads/dc02efeb-43ee-450d-a695-096ffa5ee61c.png"
          alt="Логотип КЭМП — кулак в красных бинтах"
          width={32}
          height={44}
        />
        <span className="v2-display v2-brand-name">КЭМП</span>
      </div>

      <nav className="v2-nav" aria-label="Разделы сайта">
        <ul>
          {V2_SECTIONS.map(({ title, id }) => (
            id ? (
              <li key={title}><V2SectionLink id={id}>{title}</V2SectionLink></li>
            ) : (
              <li key={title} aria-disabled="true">
                {title} <span className="v2-soon-inline">скоро</span>
              </li>
            )
          ))}
        </ul>
      </nav>

      <span className="v2-city lg:hidden">Казань</span>
    </div>
  </header>
);

export default V2Header;