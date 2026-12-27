import React, { useRef, useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from '../../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

const SketchHighlight = ({ children, color = '#FFBC42', className = '' }) => {
  const barRef = useRef(null);
  const wrapRef = useRef(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion || !barRef.current || !wrapRef.current) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        barRef.current,
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: 0.7,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: wrapRef.current,
            start: 'top 86%',
            once: true,
          },
        }
      );
    }, wrapRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <span ref={wrapRef} className={`relative inline-block ${className}`}>
      <span
        ref={barRef}
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0.5 h-[36%] rounded-sm origin-left"
        style={{ backgroundColor: color, opacity: 0.42 }}
      />
      <span className="relative z-10">{children}</span>
    </span>
  );
};

export default SketchHighlight;
