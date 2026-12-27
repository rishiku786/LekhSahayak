import React, { useRef, useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from '../../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

// Word-by-word scroll color fill (preserves full words for English & Devanagari safely)
const ScrollTextReveal = ({
  text,
  accentWords = [],
  className = '',
}) => {
  const wrapRef = useRef(null);
  const reducedMotion = useReducedMotion();
  const words = text.split(' ');

  useEffect(() => {
    if (reducedMotion || !wrapRef.current) return undefined;

    const ctx = gsap.context(() => {
      const spans = wrapRef.current.querySelectorAll('.scroll-word');
      gsap.to(spans, {
        color: (i, el) => (el.dataset.accent === 'true' ? '#2457E6' : '#102443'),
        stagger: 0.06,
        ease: 'none',
        scrollTrigger: {
          trigger: wrapRef.current,
          start: 'top 80%',
          end: 'bottom 45%',
          scrub: 0.6,
        },
      });
    }, wrapRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <p ref={wrapRef} className={className}>
      {words.map((word, idx) => {
        const clean = word.replace(/[.,!?;:]/g, '').toLowerCase();
        const isAccent = accentWords.includes(clean);
        return (
          <React.Fragment key={`${word}-${idx}`}>
            <span
              className="scroll-word transition-colors"
              data-accent={isAccent ? 'true' : 'false'}
              style={{
                color: reducedMotion ? (isAccent ? '#2457E6' : '#102443') : '#B6C1D1',
              }}
            >
              {word}
            </span>
            {idx < words.length - 1 ? ' ' : ''}
          </React.Fragment>
        );
      })}
    </p>
  );
};

export default ScrollTextReveal;
