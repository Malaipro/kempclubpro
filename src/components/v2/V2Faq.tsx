import { useState } from 'react';
import { useV2Reveal } from './useV2Reveal';
import { V2_FAQ } from './v2Faq';

// Частые вопросы /v2. Открыт не более одного ответа; повторное нажатие закрывает его.
const V2Faq = () => {
  const root = useV2Reveal<HTMLElement>();
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <section id="faq" ref={root} className="v2-faq" aria-labelledby="v2-faq-title">
      <div className="v2-container v2-faq-grid">
        <div className="v2-faq-head" data-reveal>
          <p className="v2-eyebrow">Частые вопросы</p>
          <h2 id="v2-faq-title" className="v2-display v2-faq-title">
            Вопросы, которые возникают перед первым шагом<span className="v2-dot">.</span>
          </h2>
        </div>

        <ul className="v2-faq-list" data-reveal>
          {V2_FAQ.map((item, index) => {
            const open = openId === item.id;
            const buttonId = `v2-faq-q-${item.id}`;
            const panelId = `v2-faq-a-${item.id}`;
            return (
              <li key={item.id} className="v2-faq-item" data-open={open}>
                <h3 className="v2-faq-question">
                  <button
                    type="button"
                    id={buttonId}
                    className="v2-faq-trigger"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => setOpenId(open ? null : item.id)}
                  >
                    <span className="v2-faq-num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                    <span className="v2-faq-text">{item.question}</span>
                    <span className="v2-faq-icon" aria-hidden="true" />
                  </button>
                </h3>
                <div id={panelId} role="region" aria-labelledby={buttonId} className="v2-faq-panel" hidden={!open}>
                  <p>{item.answer}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
};

export default V2Faq;