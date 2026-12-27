import React, { useRef, useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from '../../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

const SketchCheck = ({
  size = 44,
  color = '#16805B',
  bg = '#DDF5E9',
  scrollTriggered = false,
  className = '',
}) => {
  const circleRef = useRef(null);
  const checkRef = useRef(null);
  const wrapRef = useRef(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const c = circleRef.current;
    const ch = checkRef.current;
    if (!c || !ch) return undefined;

    const cLen = c.getTotalLength();
    const chLen = ch.getTotalLength();

    if (reducedMotion) {
      c.style.strokeDasharray = `${cLen}`;
      c.style.strokeDashoffset = '0';
      ch.style.strokeDasharray = `${chLen}`;
      ch.style.strokeDashoffset = '0';
      return undefined;
    }

    const ctx = gsap.context(() => {
      gsap.set(c, { strokeDasharray: cLen, strokeDashoffset: cLen });
      gsap.set(ch, { strokeDasharray: chLen, strokeDashoffset: chLen });

      const tl = gsap.timeline(
        scrollTriggered
          ? {
              scrollTrigger: {
                trigger: wrapRef.current,
                start: 'top 88%',
                once: true,
              },
            }
          : {}
      );

      tl.to(c, { strokeDashoffset: 0, duration: 0.45, ease: 'power2.out' })
        .to(ch, { strokeDashoffset: 0, duration: 0.35, ease: 'back.out(1.4)' }, '-=0.12');
    }, wrapRef);

    return () => ctx.revert();
  }, [reducedMotion, scrollTriggered]);

  return (
    <span ref={wrapRef} className={`inline-flex items-center justify-center ${className}`}>
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="20" fill={bg} />
        <path
          ref={circleRef}
          d="M24 4C35.2 4 44 12.8 44 24C44 35.2 35.2 44 24 44C12.8 44 4 35.2 4 24C4 13.4 12.1 4.9 22.4 4.1"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          ref={checkRef}
          d="M15.5 24.5L21.5 30.5L33 18"
          stroke={color}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
};

export default SketchCheck;
