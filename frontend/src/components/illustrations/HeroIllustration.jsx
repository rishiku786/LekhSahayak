import React, { useEffect, useRef } from 'react';
import { motion as Motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { gsap } from 'gsap';
import heroCitizenWebp from '../../assets/illustrations/hero-citizen.webp';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const HeroIllustration = () => {
  const wrapRef = useRef(null);
  const planePathRef = useRef(null);
  const planeGroupRef = useRef(null);
  const reducedMotion = useReducedMotion();

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 120, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 120, damping: 24 });
  const depthX = useTransform(smoothX, [-1, 1], [-10, 10]);
  const depthY = useTransform(smoothY, [-1, 1], [-8, 8]);

  useEffect(() => {
    if (reducedMotion || !planePathRef.current || !planeGroupRef.current) return undefined;

    const path = planePathRef.current;
    const plane = planeGroupRef.current;
    const len = path.getTotalLength();

    const ctx = gsap.context(() => {
      gsap.set(path, { strokeDasharray: '6 6' });
      const prog = { t: 0 };
      gsap.to(prog, {
        t: 1,
        duration: 2.2,
        delay: 0.45,
        ease: 'power2.inOut',
        onUpdate: () => {
          const pt = path.getPointAtLength(len * prog.t);
          const ptNext = path.getPointAtLength(Math.min(len, len * prog.t + 2));
          const angle = (Math.atan2(ptNext.y - pt.y, ptNext.x - pt.x) * 180) / Math.PI;
          plane.setAttribute('transform', `translate(${pt.x}, ${pt.y}) rotate(${angle})`);
        },
      });
    }, wrapRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const handleMouseMove = (e) => {
    if (reducedMotion || !wrapRef.current) return;
    const rect = wrapRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    mouseX.set(nx);
    mouseY.set(ny);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <div
      ref={wrapRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full max-w-[640px] mx-auto select-none"
    >
      {/* Subtle drifting sky clouds behind illustration */}
      <svg
        viewBox="0 0 600 110"
        fill="none"
        aria-hidden="true"
        className="w-full h-auto -mb-10 pointer-events-none"
      >
        <g className="animate-drift-slow">
          <path
            d="M72 58 C72 47 83 39 96 42 C102 31 121 31 127 42 C138 41 146 49 145 58 Z"
            fill="#EAF3FF"
            stroke="#CBD5E1"
            strokeWidth="1.4"
          />
          <path
            d="M420 44 C420 35 429 29 439 31 C444 22 460 22 465 32 C474 31 481 37 480 44 Z"
            fill="#EAF3FF"
            stroke="#CBD5E1"
            strokeWidth="1.4"
          />
        </g>
        {/* Birds */}
        <path d="M262 38 Q269 31 276 38 Q283 31 290 38" stroke="#58677C" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M306 25 Q311 20 316 25 Q321 20 326 25" stroke="#58677C" strokeWidth="1.5" strokeLinecap="round" />
      </svg>

      {/* Main layered citizen illustration blending seamlessly into warm paper background */}
      <Motion.div
        style={reducedMotion ? undefined : { x: depthX, y: depthY }}
        className="relative"
      >
        <img
          src={heroCitizenWebp}
          alt="An Indian citizen speaking into a smartphone on a neighbourhood street to file a civic complaint"
          width={1024}
          height={768}
          fetchPriority="high"
          className="w-full h-auto mix-blend-multiply"
        />

        {/* Curved dotted flight path + animated paper plane */}
        <svg
          viewBox="0 0 600 420"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
        >
          <path
            ref={planePathRef}
            d="M275 182 C340 120 420 90 520 76"
            stroke="#2457E6"
            strokeWidth="2.2"
            strokeOpacity="0.65"
            strokeLinecap="round"
          />
          <g ref={planeGroupRef} transform="translate(520, 76) rotate(-10)">
            <path
              d="M-12 -6 L14 0 L-12 7 L-7 0 Z"
              fill="#FFFFFF"
              stroke="#102443"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path d="M-7 0 L14 0" stroke="#2457E6" strokeWidth="1.4" />
          </g>
        </svg>

        {/* Floating voice waveform + document badge */}
        <div
          className="animate-float-gentle hidden sm:flex items-center gap-3 px-4 py-2.5 rounded-2xl border border-[#E3E7EE] bg-[#FFFFFF]/95 shadow-md absolute -left-2 bottom-10"
        >
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF3FF] text-[#2457E6]">
            <span className="animate-pulse-ring absolute inset-0 rounded-xl border-2 border-[#2457E6]/40" />
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="9" y="3" width="6" height="11" rx="3" stroke="#2457E6" strokeWidth="2" />
              <path d="M6 11 A6 6 0 0 0 18 11 M12 17 V21 M9 21 H15" stroke="#2457E6" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </span>
          <div>
            <p className="text-xs font-bold text-[#102443]">Voice &rarr; Formal Draft</p>
            <div className="flex items-end gap-1 h-3 mt-1" aria-hidden="true">
              {[7, 12, 9, 14, 8, 11].map((h, i) => (
                <span
                  key={i}
                  className="w-1 rounded-full bg-[#FFBC42]"
                  style={{ height: `${h}px` }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Location marker + verified pin pill */}
        <div
          className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#E3E7EE] bg-[#FFFFFF]/95 shadow-md absolute right-2 bottom-6"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[#16805B]" />
          <span className="text-xs font-bold text-[#102443]">Routed by AI &bull; GPS Ready</span>
        </div>
      </Motion.div>
    </div>
  );
};

export default HeroIllustration;
