import React, { useEffect, useRef, useState, useCallback } from 'react';
import Lenis from 'lenis';
import { PlayfulCursor } from './components/ui/PlayfulCursor';
import { EditorialNavbar } from './components/ui/EditorialNavbar';
import { ScrollAnnotations } from './components/ui/ScrollAnnotations';

import { EditorialHero } from './components/sections/EditorialHero';
import { SelectedWorkSection } from './components/sections/SelectedWorkSection';
import { ProjectIndexSection } from './components/sections/ProjectIndexSection';
import { FreelanceServicesSection } from './components/sections/FreelanceServicesSection';
import { StackSection } from './components/sections/StackSection';
import { AboutSection } from './components/sections/AboutSection';
import { LetsBuildSection } from './components/sections/LetsBuildSection';
import { FooterSection } from './components/sections/FooterSection';
import { FantaCompanion } from './components/fanta/FantaCompanion';

const SECTION_IDS = [
  'hero',
  'work',
  'index',
  'services',
  'stack',
  'about',
  'contact',
] as const;

export const App: React.FC = () => {
  const lenisRef = useRef<Lenis | null>(null);
  const [activeSection, setActiveSection] = useState<string>('hero');
  const [selectedService, setSelectedService] = useState<string | undefined>(
    undefined
  );

  useEffect(() => {
    // Initialize Lenis smooth scroll for physical, snappy momentum
    const lenis = new Lenis({
      duration: 1.0,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    let animationFrameId: number;

    function raf(time: number) {
      lenis.raf(time);
      animationFrameId = requestAnimationFrame(raf);
    }
    animationFrameId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(animationFrameId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Track active visible section so Fanta companion can move around the app dynamically
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        let bestEntry: IntersectionObserverEntry | null = null;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (
              !bestEntry ||
              entry.intersectionRatio > bestEntry.intersectionRatio
            ) {
              bestEntry = entry;
            }
          }
        }
        if (bestEntry?.target?.id) {
          setActiveSection(bestEntry.target.id);
        }
      },
      {
        rootMargin: '-20% 0px -45% 0px',
        threshold: [0.1, 0.25, 0.5],
      }
    );

    for (const id of SECTION_IDS) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  const handleScrollToSection = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    setActiveSection(id);
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -88 });
    } else {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleStartProjectClick = useCallback(
    (serviceTitle?: string) => {
      if (serviceTitle) {
        setSelectedService(serviceTitle);
      }
      handleScrollToSection('contact');
    },
    [handleScrollToSection]
  );

  return (
    <div className="min-h-screen bg-[#F4F4F0] flex flex-col items-center justify-start text-[#000000] selection:bg-[#FAFF00] selection:text-[#000000] antialiased">
      {/* Precision Playful Desktop Cursor */}
      <PlayfulCursor />

      {/* Top Scroll Indicator (Electric Yellow discreet bar) */}
      <ScrollAnnotations />

      {/* Persistent Living AI Voice Companion */}
      <FantaCompanion
        onScrollToSection={handleScrollToSection}
        activeSection={activeSection}
      />

      {/* ── COMIC-BRUTALIST VIEWPORT CONTAINER (1440px Max Width) ── */}
      <div className="viewport-shell w-full max-w-[1440px] relative transition-all duration-300">
        {/* Navigation Bar */}
        <EditorialNavbar
          onContactClick={() => handleScrollToSection('contact')}
          onNavigate={handleScrollToSection}
        />

        {/* ── COMIC-BRUTALIST PERSONAL BRAND PORTFOLIO ── */}
        <main className="relative w-full overflow-x-clip">
          {/* 01: HERO — Headline, 3 CTA Buttons, 2x2 Photo Collage */}
          <EditorialHero
            onExploreClick={() => handleScrollToSection('work')}
            onTalkClick={() => handleScrollToSection('contact')}
          />

          {/* 02: SELECTED WORK — OpportunX, Rakshatantra AI, TravelSphere, Videoy, OceanRaksha */}
          <SelectedWorkSection />

          {/* 03: PROJECT ARCHIVE — Table of Builds with Direct Repo Links */}
          <ProjectIndexSection />

          {/* 04: FREELANCE SERVICES — 5 Client Services, 4-Step Ship Process, Ready to Ship CTA */}
          <FreelanceServicesSection
            onStartProjectClick={handleStartProjectClick}
          />

          {/* 05: TECHNICAL ARSENAL — Categorized Skills */}
          <StackSection />

          {/* 06: ABOUT HASISH — Builder Identity, Benchmarks & Proof of Work, Leadership & Education */}
          <AboutSection />

          {/* 07: LET'S CREATE SOMETHING BOLD — Contact Hub & Direct / Google Form */}
          <LetsBuildSection selectedService={selectedService} />

          {/* 08: FOOTER — Comic-Brutalist Footer with Socials & Top Return */}
          <FooterSection
            onScrollToTop={() => handleScrollToSection('hero')}
            onNavigate={handleScrollToSection}
          />
        </main>
      </div>
    </div>
  );
};
export default App;
