import { useEffect, useRef } from 'react';

// Лёгкое появление блоков [data-reveal] при прокрутке. Без поддержки или при «уменьшении движения» всё видно сразу.
export const useV2Reveal = <T extends HTMLElement>() => {
  const root = useRef<T>(null);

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

  return root;
};