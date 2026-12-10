import { useEffect } from 'react';
import { V2_SEO_MODE, getV2Head, getV2MetaOverrides } from './v2Seo';

// Подменяет существующие метатеги на время показа /v2 и возвращает прежние значения при уходе.
// Новые robots/description/canonical/JSON-LD не создаются, поэтому конфликтующих значений в <head> нет.
const V2Seo = () => {
  useEffect(() => {
    const head = getV2Head(V2_SEO_MODE);
    if (!head.managedByPage) return;

    const previousTitle = document.title;
    document.title = head.title;

    const undo = getV2MetaOverrides(head).flatMap(([attr, key, content]) => {
      // Все совпадающие теги: действующая главная при посещении добавляет второй description.
      const existing = Array.from(document.head.querySelectorAll<HTMLMetaElement>(`meta[${attr}="${key}"]`));
      if (existing.length === 0) {
        const created = document.createElement('meta');
        created.setAttribute(attr, key);
        created.setAttribute('content', content);
        document.head.appendChild(created);
        return [() => created.remove()];
      }
      return existing.map(tag => {
        const previous = tag.getAttribute('content');
        tag.setAttribute('content', content);
        return () => (previous === null ? tag.removeAttribute('content') : tag.setAttribute('content', previous));
      });
    });

    return () => {
      undo.forEach(restore => restore());
      document.title = previousTitle;
    };
  }, []);

  return null;
};

export default V2Seo;