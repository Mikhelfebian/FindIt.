import React, { useCallback, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { LenisContext, type ScrollToParams } from './lenisStore';

gsap.registerPlugin(ScrollTrigger);

export const LenisProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.4,
      autoRaf: false,
      respectReducedMotion: true,
    });

    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.off('scroll', ScrollTrigger.update);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const scrollTo = useCallback(
    (target: number | string | HTMLElement, options?: ScrollToParams) => {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const instance = lenisRef.current;

      if (instance) {
        instance.scrollTo(target, {
          offset: options?.offset ?? 0,
          duration: prefersReduced ? 0 : (options?.duration ?? 1.05),
          immediate: prefersReduced || options?.immediate,
        });
        return;
      }

      if (typeof target === 'number') {
        window.scrollTo({ top: target, behavior: prefersReduced ? 'auto' : 'smooth' });
        return;
      }

      const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
      if (el) {
        el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
      }
    },
    []
  );

  const refreshScroll = useCallback(() => {
    lenisRef.current?.resize();
    ScrollTrigger.refresh();
  }, []);

  return (
    <LenisContext.Provider value={{ scrollTo, refreshScroll }}>
      {children}
    </LenisContext.Provider>
  );
};
