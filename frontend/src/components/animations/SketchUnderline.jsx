import React, { useRef, useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from '../../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

const SketchUnderline = ({
  color = '#FFBC42',
  strokeWidth = 4,
  delay = 0.25,
  duration = 0.8,
  scrollTriggered = false,
  showPencil = false,
  className = '',
}) => {
  const pathRef = useRef(null);
  const pencilRef = useRef(null);
  const wrapRef = useRef(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const path = pathRef.current;
    if (!path) return undefined;

    const length = path.getTotalLength();
    if (reducedMotion) {
      path.style.strokeDasharray = `${length}`;
      path.style.strokeDashoffset = '0';
      if (pencilRef.current) pencilRef.current.style.opacity = '0';
      return undefined;
    }

    const ctx = gsap.context(() => {
      gsap.set(path, {
        strokeDasharray: length,
        strokeDashoffset: length,
      });

      const progressObj = { value: 0 };
      const animVars = {
        value: 1,
        duration,
        delay: scrollTriggered ? 0 : delay,
        ease: 'power3.out',
        onUpdate: () => {
          const drawn = length * progressObj.value;
          path.style.strokeDashoffset = `${length - drawn}`;
          if (showPencil && pencilRef.current) {
            const pt = path.getPointAtLength(drawn);
            pencilRef.current.style.opacity = progressObj.value > 0.02 && progressObj.value < 0.98 ? '1' : '0';
            pencilRef.current.setAttribute('transform', `translate(${pt.x}, ${pt.y})`);
          }
        },
      };

      if (scrollTriggered) {
        animVars.scrollTrigger = {
          trigger: wrapRef.current,
          start: 'top 86%',
          once: true,
        };
      }

      gsap.to(progressObj, animVars);
    }, wrapRef);

    return () => ctx.revert();
  }, [delay, duration, reducedMotion, scrollTriggered, showPencil]);

  return (
    <span ref={wrapRef} className={`block w-full pointer-events-none select-none ${className}`} aria-hidden="true">
      <svg viewBox="0 0 260 22" fill="none" className="w-full h-4 overflow-visible">
        <path
          ref={pathRef}
          d="M4 14.5C58 6.5 142 5.2 254 11.8"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {showPencil && (
          <g ref={pencilRef} style={{ opacity: 0 }}>
            <path d="M0 0 L6 -14 L12 -11 L5 1 Z" fill="#FFBC42" stroke="#102443" strokeWidth="1.2" />
            <circle cx="1.2" cy="-0.8" r="1.3" fill="#102443" />
          </g>
        )}
      </svg>
    </span>
  );
};

export default SketchUnderline;
