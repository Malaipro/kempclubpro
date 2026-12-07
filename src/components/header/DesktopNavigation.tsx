
import React from 'react';
import { MessageSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MenuItem } from './types';

interface DesktopNavigationProps {
  menuItems: MenuItem[];
  scrollToSection: (sectionId: string) => void;
}

export const DesktopNavigation: React.FC<DesktopNavigationProps> = ({ 
  menuItems, 
  scrollToSection 
}) => {
  return (
    <nav aria-label="Разделы сайта" className="hidden md:flex items-center gap-3 lg:gap-6 whitespace-nowrap">
      {menuItems.map((item) => (
        item.href ? (
          <Link
            key={item.id}
            to={item.href}
            className="text-black font-medium hover:text-kamp-accent transition-colors text-xs lg:text-sm"
          >
            {item.label}
          </Link>
        ) : (
          <button
            key={item.id}
            onClick={() => scrollToSection(item.id)}
            className="text-black font-medium hover:text-kamp-accent transition-colors text-xs lg:text-sm"
          >
            {item.label}
          </button>
        )
      ))}
      <a
        href="https://t.me/Dmitriy116"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 text-black font-medium hover:text-kamp-accent transition-colors text-xs lg:text-sm"
      >
        <MessageSquare size={14} className="shrink-0" aria-hidden="true" />
        Задать вопрос
      </a>
    </nav>
  );
};
