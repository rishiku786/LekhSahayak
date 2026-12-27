import React, { useRef, useEffect, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from '../../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

const AnimatedCounter = ({ value, suffix = '', className = '' }) => {
  const wrapRef = useRef(null);
  const reducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const numeric = Number(value);
    if (reducedMotion || !Number.isFinite(numeric) || !wrapRef.current) {
      return undefined;
    }

    const counter = { val: 0 };
    const ctx = gsap.context(() => {
      gsap.to(counter, {
        val: numeric,
        duration: 1.1,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: wrapRef.current,
          start: 'top 88%',
          once: true,
        },
        onUpdate: () => setDisplay(Math.round(counter.val)),
      });
    }, wrapRef);

    return () => ctx.revert();
  }, [value, reducedMotion]);

  const shownValue = reducedMotion || !Number.isFinite(Number(value)) ? value : display;

  return (
    <span ref={wrapRef} className={`tabular-nums ${className}`}>
      {shownValue}
      {suffix}
    </span>
  );
};

export default AnimatedCounter;
