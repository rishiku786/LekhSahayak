import React, { useRef, useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from '../../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

// Line-by-line mask reveal (never splits Unicode/Devanagari characters inside words)
const AnimatedHeading = ({
  lines = [],
  as = 'h2',
  className = '',
  scrollTriggered = true,
  delay = 0,
}) => {
  const HeadingTag = as;
  const wrapRef = useRef(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion || !wrapRef.current) return undefined;

    const ctx = gsap.context(() => {
      const items = wrapRef.current.querySelectorAll('.reveal-line-inner');
      const vars = {
        yPercent: 0,
        opacity: 1,
        duration: 0.85,
        stagger: 0.1,
        delay: scrollTriggered ? 0 : delay,
        ease: 'power4.out',
      };
      if (scrollTriggered) {
        vars.scrollTrigger = {
          trigger: wrapRef.current,
          start: 'top 86%',
          once: true,
        };
      }
      gsap.fromTo(items, { yPercent: 110, opacity: 0 }, vars);
    }, wrapRef);

    return () => ctx.revert();
  }, [delay, reducedMotion, scrollTriggered]);

  return (
    <HeadingTag ref={wrapRef} className={className}>
      {lines.map((line, idx) => (
        <span key={idx} className="block overflow-hidden pb-1">
          <span className="reveal-line-inner block">{line}</span>
        </span>
      ))}
    </HeadingTag>
  );
};

export default AnimatedHeading;
