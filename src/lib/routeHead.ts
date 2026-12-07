import { useEffect } from 'react';

export interface RouteHead { canonical?: string; robots?: string; description?: string; }

// Меняет уже существующие теги из index.html на время показа страницы и возвращает их обратно,
// чтобы на странице не появлялись второй canonical, robots или description.
export const useRouteHead = ({ canonical, robots, description }: RouteHead) => {
  useEffect(() => {
    const targets: Array<[Element | null, string, string | undefined]> = [
      [document.head.querySelector('link[rel="canonical"]'), 'href', canonical],
      [document.head.querySelector('meta[name="robots"]'), 'content', robots],
      [document.head.querySelector('meta[name="description"]'), 'content', description],
    ];
    const restore = targets
      .filter(([el, , value]) => el && value)
      .map(([el, attr, value]) => {
        const previous = el!.getAttribute(attr);
        el!.setAttribute(attr, value!);
        return () => { if (previous !== null) el!.setAttribute(attr, previous); };
      });
    return () => restore.forEach((fn) => fn());
  }, [canonical, robots, description]);
};
