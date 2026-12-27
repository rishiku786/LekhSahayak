import React, { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const SESSION_PRELOADER_KEY = 'lekhsahayak-preloader-seen';

const Preloader = ({ onDone }) => {
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    if (window.location.pathname !== '/') return false;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
    try {
      return window.sessionStorage.getItem(SESSION_PRELOADER_KEY) !== '1';
    } catch {
      return false;
    }
  });

  const overlayRef = useRef(null);
  const docOutlineRef = useRef(null);
  const line1Ref = useRef(null);
  const line2Ref = useRef(null);
  const pinRef = useRef(null);
  const checkRef = useRef(null);
  const pencilRef = useRef(null);
  const brandRef = useRef(null);

  useEffect(() => {
    if (!visible || reducedMotion) {
      try {
        window.sessionStorage.setItem(SESSION_PRELOADER_KEY, '1');
      } catch {
        // ignore storage errors
      }
      if (onDone) onDone();
      return undefined;
    }

    const ctx = gsap.context(() => {
      const prepPath = (el) => {
        if (!el) return 0;
        const len = el.getTotalLength();
        gsap.set(el, { strokeDasharray: len, strokeDashoffset: len });
        return len;
      };

      const docLen = prepPath(docOutlineRef.current);
      prepPath(line1Ref.current);
      prepPath(line2Ref.current);
      prepPath(pinRef.current);
      prepPath(checkRef.current);

      const tl = gsap.timeline({
        onComplete: () => {
          try {
            window.sessionStorage.setItem(SESSION_PRELOADER_KEY, '1');
          } catch {
            // ignore storage errors
          }
          setVisible(false);
          if (onDone) onDone();
        },
      });

      const docProgress = { t: 0 };
      tl.to(docProgress, {
        t: 1,
        duration: 0.65,
        ease: 'power2.inOut',
        onUpdate: () => {
          if (!docOutlineRef.current) return;
          const drawn = docLen * docProgress.t;
          docOutlineRef.current.style.strokeDashoffset = `${docLen - drawn}`;
          if (pencilRef.current) {
            const pt = docOutlineRef.current.getPointAtLength(drawn);
            pencilRef.current.setAttribute('transform', `translate(${pt.x}, ${pt.y})`);
          }
        },
      })
        .to(line1Ref.current, { strokeDashoffset: 0, duration: 0.25, ease: 'power2.out' })
        .to(line2Ref.current, { strokeDashoffset: 0, duration: 0.22, ease: 'power2.out' }, '-=0.1')
        .to(pinRef.current, { strokeDashoffset: 0, duration: 0.28, ease: 'power2.out' }, '-=0.08')
        .to(checkRef.current, { strokeDashoffset: 0, duration: 0.28, ease: 'back.out(1.4)' }, '-=0.06')
        .to(pencilRef.current, { opacity: 0, duration: 0.15 }, '-=0.15')
        .fromTo(brandRef.current, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.32, ease: 'power3.out' }, '-=0.1')
        .to(overlayRef.current, { yPercent: -100, duration: 0.45, ease: 'power3.inOut', delay: 0.18 });
    }, overlayRef);

    // Failsafe timeout so user is never blocked
    const fallbackTimer = setTimeout(() => {
      try {
        window.sessionStorage.setItem(SESSION_PRELOADER_KEY, '1');
      } catch {
        // ignore
      }
      setVisible(false);
      if (onDone) onDone();
    }, 2600);

    return () => {
      clearTimeout(fallbackTimer);
      ctx.revert();
    };
  }, [visible, reducedMotion, onDone]);

  if (!visible) return null;

  return (
    <div
      ref={overlayRef}
      role="status"
      aria-label="Loading LekhSahayak"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center px-6"
      style={{ backgroundColor: '#F8F5EC' }}
    >
      <svg viewBox="0 0 140 140" className="w-32 h-32 overflow-visible" fill="none" aria-hidden="true">
        {/* Document outline */}
        <path
          ref={docOutlineRef}
          d="M32 22 H92 L108 38 V114 C108 117 106 119 103 119 H32 C29 119 27 117 27 114 V27 C27 24 29 22 32 22 Z"
          stroke="#102443"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="#FFFFFF"
        />
        {/* Handwritten complaint lines */}
        <path ref={line1Ref} d="M42 54 H84" stroke="#102443" strokeWidth="3" strokeLinecap="round" />
        <path ref={line2Ref} d="M42 70 H76" stroke="#FFBC42" strokeWidth="3.5" strokeLinecap="round" />
        {/* Royal blue location pin */}
        <path
          ref={pinRef}
          d="M84 94 C84 88 89 83 94 83 C99 83 104 88 104 94 C104 101 94 111 94 111 C94 111 84 101 84 94 Z"
          stroke="#2457E6"
          strokeWidth="2.8"
          strokeLinejoin="round"
          fill="#EAF3FF"
        />
        {/* Success green checkmark */}
        <path
          ref={checkRef}
          d="M42 96 L51 105 L68 86"
          stroke="#16805B"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Animated pencil tip */}
        <g ref={pencilRef}>
          <path d="M0 0 L8 -20 L16 -16 L6 2 Z" fill="#FFBC42" stroke="#102443" strokeWidth="1.6" />
          <circle cx="1.5" cy="-1" r="1.8" fill="#102443" />
        </g>
      </svg>

      <div ref={brandRef} className="mt-4 text-center opacity-0">
        <p className="font-heading text-2xl font-extrabold tracking-tight text-[#102443]">
          Lekh<span className="text-[#2457E6]">Sahayak</span>
        </p>
        <p className="font-hand text-lg text-[#58677C] mt-0.5">From voice to civic action</p>
      </div>
    </div>
  );
};

export default Preloader;
