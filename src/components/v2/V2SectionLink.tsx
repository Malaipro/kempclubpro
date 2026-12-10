import type { MouseEvent, ReactNode } from 'react';

// Ссылка на готовый раздел страницы /v2: плавная прокрутка, без смены адреса и запросов.
const V2SectionLink = ({ id, children }: { id: string; children: ReactNode }) => {
  const scroll = (event: MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <a className="v2-section-link" href={`#${id}`} onClick={scroll}>
      {children}
    </a>
  );
};

export default V2SectionLink;