import { ArrowUpRight, MapPin, Phone } from 'lucide-react';

// Только подтверждённые публичные контакты; юридические ссылки добавляются после утверждения документов.
const V2Footer = () => (
  <footer className="v2-footer" aria-label="Контакты КЭМП">
    <div className="v2-container">
      <div className="v2-footer-grid">
        <div className="v2-footer-identity">
          <div className="v2-footer-brand">
            <img src="/lovable-uploads/dc02efeb-43ee-450d-a695-096ffa5ee61c.png" alt="Логотип КЭМП — кулак в красных бинтах" width={32} height={44} loading="lazy" />
            <span className="v2-display v2-footer-name">КЭМП</span>
          </div>
          <p className="v2-footer-description">Клуб Эффективного Мужского Прогресса</p>
        </div>
        <address className="v2-footer-contact">
          <p className="v2-footer-location"><MapPin size={18} aria-hidden="true" /><span>Казань, ул. Павлюхина, 108б к2</span></p>
          <a className="v2-footer-phone" href="tel:+79673785151"><Phone size={18} aria-hidden="true" />+7 (967) 378-51-51</a>
        </address>
        <nav className="v2-footer-social" aria-label="Связаться с КЭМП">
          <a href="https://t.me/Dmitriy116" target="_blank" rel="noopener noreferrer">Telegram<ArrowUpRight size={16} aria-hidden="true" /><span className="sr-only"> — Дмитрий Андреев, в новой вкладке</span></a>
          <a href="https://wa.me/79673785151" target="_blank" rel="noopener noreferrer">WhatsApp<ArrowUpRight size={16} aria-hidden="true" /><span className="sr-only"> — в новой вкладке</span></a>
          <a href="https://vk.com/kemp_ryx" target="_blank" rel="noopener noreferrer">ВКонтакте<ArrowUpRight size={16} aria-hidden="true" /><span className="sr-only"> — в новой вкладке</span></a>
        </nav>
      </div>
      <p className="v2-footer-copyright">© 2026 КЭМП.</p>
    </div>
  </footer>
);

export default V2Footer;