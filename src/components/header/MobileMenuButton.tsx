
import React from 'react';
import { Menu, X } from 'lucide-react';

interface MobileMenuButtonProps {
  isOpen: boolean;
  toggleMenu: () => void;
}

export const MobileMenuButton: React.FC<MobileMenuButtonProps> = ({ 
  isOpen, 
  toggleMenu 
}) => {
  return (
    <button 
      type="button"
      className="inline-flex items-center justify-center rounded-md bg-white/80 p-1.5 text-black hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      onClick={toggleMenu}
      aria-label={isOpen ? "Закрыть меню" : "Открыть меню"}
      aria-expanded={isOpen}
    >
      {isOpen ? <X size={24} /> : <Menu size={24} />}
    </button>
  );
};
