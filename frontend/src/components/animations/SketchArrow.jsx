import React, { useRef, useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from '../../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

const SketchArrow = ({
  color = '#102443',
  delay = 0.5,
  duration = 0.75,
  scrollTriggered = false,
  className = '',
}) => {
  const shaftRef = useRef(null);
  const headRef = useRef(null);
  const wrapRef = useRef(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const shaft = shaftRef.current;
    const head = headRef.current;
    if (!shaft || !head) return undefined;

    const shaftLen = shaft.getTotalLength();
    const headLen = head.getTotalLength();

    if (reducedMotion) {
      shaft.style.strokeDasharray = `${shaftLen}`;
      shaft.style.strokeDashoffset = '0';
      head.style.strokeDasharray = `${headLen}`;
      head.style.strokeDashoffset = '0';
      return undefined;
    }

    const ctx = gsap.context(() => {
      gsap.set(shaft, { strokeDasharray: shaftLen, strokeDashoffset: shaftLen });
      gsap.set(head, { strokeDasharray: headLen, strokeDashoffset: headLen });

      const tl = gsap.timeline({
        delay: scrollTriggered ? 0 : delay,
        ...(scrollTriggered
          ? {
              scrollTrigger: {
                trigger: wrapRef.current,
                start: 'top 86%',
                once: true,
              },
            }
          : {}),
      });

      tl.to(shaft, { strokeDashoffset: 0, duration: duration * 0.72, ease: 'power2.out' })
        .to(head, { strokeDashoffset: 0, duration: duration * 0.35, ease: 'power2.out' }, '-=0.1');
    }, wrapRef);

    return () => ctx.revert();
  }, [delay, duration, reducedMotion, scrollTriggered]);

  return (
    <span ref={wrapRef} className={`inline-block pointer-events-none select-none ${className}`} aria-hidden="true">
      <svg viewBox="0 0 92 48" fill="none" className="w-20 h-11 overflow-visible">
        <path
          ref={shaftRef}
          d="M5 9C24 6 48 16 66 36"
          stroke={color}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          ref={headRef}
          d="M55 36.5L68 38L66 25"
          stroke={color}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
};

export default SketchArrow;
