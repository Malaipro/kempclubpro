
import React, { useState, useEffect, useRef } from 'react';
import { Logo } from './header/Logo';
import { DesktopNavigation } from './header/DesktopNavigation';
import { MobileMenu } from './header/MobileMenu';
import { MobileMenuButton } from './header/MobileMenuButton';
import { AuthButtons } from './header/AuthButtons';
import { MenuItem } from './header/types';
import { useIsMobile } from '@/hooks/use-mobile';

export const Header: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const isMobile = useIsMobile();
  const lastScrollY = useRef(0);
  const scrollThreshold = isMobile ? 30 : 60; // Lower threshold on mobile

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      // Check if scrolled past threshold for styling
      setIsScrolled(currentScrollY > 10);
      
      // Handle header visibility based on scroll direction
      if (currentScrollY > lastScrollY.current && currentScrollY > scrollThreshold) {
        // Scrolling down & past initial threshold - hide header
        setIsHeaderVisible(false);
      } else {
        // Scrolling up or near top - show header
        setIsHeaderVisible(true);
      }
      
      // Update scroll position ref
      lastScrollY.current = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [scrollThreshold]);

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  const scrollToSection = (sectionId: string) => {
    const section = document.getElementById(sectionId);
    if (section) {
      // Close mobile menu when navigating
      setIsOpen(false);
      
      const offset = isMobile ? 50 : 80; // Smaller offset on mobile
      window.scrollTo({
        top: section.offsetTop - offset,
        behavior: 'smooth'
      });
    }
  };

  const handleLogoClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setIsOpen(false);
  };

  const menuItems: MenuItem[] = [
    { id: 'about', label: 'О клубе' },
    { id: 'journey', label: 'Твой путь' },
    { id: 'program', label: 'Программа' },
    { id: 'results', label: 'Результаты' },
    { id: 'contact', label: 'Контакты' },
  ];

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        isScrolled ? 'bg-white shadow-md' : 'bg-white/90 backdrop-blur-md'
      } ${isHeaderVisible ? 'translate-y-0' : '-translate-y-full'}`}
    >
      <div className="kamp-container flex h-14 items-center justify-between gap-3 md:h-20 lg:gap-6">
        <Logo onClick={handleLogoClick} />
        <DesktopNavigation menuItems={menuItems} scrollToSection={scrollToSection} />
        <div className="flex shrink-0 items-center gap-2 lg:gap-3">
          <AuthButtons />
          <MobileMenuButton isOpen={isOpen} toggleMenu={toggleMenu} />
        </div>
      </div>
      <MobileMenu
        isOpen={isOpen}
        menuItems={menuItems}
        scrollToSection={scrollToSection}
        setIsOpen={setIsOpen}
      />
    </header>
  );
};
