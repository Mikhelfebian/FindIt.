import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface ScrollWordTitleProps {
  text: string;
  as?: 'h1' | 'h2' | 'h3' | 'h4';
  className?: string;
  stagger?: number;
  duration?: number;
  start?: string;
  delay?: number;
}

export const ScrollWordTitle: React.FC<ScrollWordTitleProps> = ({
  text,
  as: Tag = 'h2',
  className = '',
  stagger = 0.065,
  duration = 0.62,
  start = 'top 88%',
  delay = 0,
}) => {
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const words = text.trim().split(/\s+/).filter(Boolean);

  useEffect(() => {
    const el = headingRef.current;
    if (!el) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const wordNodes = el.querySelectorAll<HTMLElement>('.gsap-word-unit');
      if (!wordNodes.length) return;

      gsap.fromTo(
        wordNodes,
        {
          yPercent: 115,
          opacity: 0,
          rotate: 1.5,
        },
        {
          yPercent: 0,
          opacity: 1,
          rotate: 0,
          duration,
          delay,
          stagger,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start,
            once: true,
          },
        }
      );
    }, el);

    return () => ctx.revert();
  }, [text, stagger, duration, start, delay]);

  return (
    <Tag ref={headingRef} className={className} aria-label={text}>
      {words.map((word, idx) => (
        <React.Fragment key={`${word}-${idx}`}>
          <span
            aria-hidden="true"
            className="inline-block overflow-hidden align-bottom py-[0.06em] -my-[0.06em]"
          >
            <span className="gsap-word-unit inline-block will-change-transform">{word}</span>
          </span>
          {idx < words.length - 1 ? ' ' : null}
        </React.Fragment>
      ))}
    </Tag>
  );
};
