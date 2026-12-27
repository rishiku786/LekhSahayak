import React, { useRef, useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from '../../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

/**
 * 4-Layer Sketch-to-Color Scroll Effect:
 * 0-30% scroll: outline draws itself
 * 30-60% scroll: pencil shading lines appear
 * 60-90% scroll: color fill progressively sweeps via clip-path
 * 90-100% scroll: final highlight pops in
 */
const SketchToColor = ({
  colorSrc,
  alt,
  className = '',
}) => {
  const wrapRef = useRef(null);
  const outlineRef = useRef(null);
  const shadingRef = useRef(null);
  const colorMaskRef = useRef(null);
  const highlightRef = useRef(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion || !wrapRef.current) return undefined;

    const ctx = gsap.context(() => {
      const outlinePaths = outlineRef.current?.querySelectorAll('path, rect, circle') || [];
      outlinePaths.forEach((p) => {
        if (typeof p.getTotalLength === 'function') {
          const len = p.getTotalLength();
          gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
        }
      });
      gsap.set(shadingRef.current, { opacity: 0 });
      gsap.set(colorMaskRef.current, { clipPath: 'inset(0% 100% 0% 0%)' });
      gsap.set(highlightRef.current, { opacity: 0, scale: 0.92 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: wrapRef.current,
          start: 'top 80%',
          end: 'bottom 45%',
          scrub: 0.65,
        },
      });

      tl.to(outlinePaths, { strokeDashoffset: 0, stagger: 0.04, duration: 0.3, ease: 'none' })
        .to(shadingRef.current, { opacity: 0.55, duration: 0.3, ease: 'none' })
        .to(colorMaskRef.current, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.3, ease: 'none' })
        .to(highlightRef.current, { opacity: 1, scale: 1, duration: 0.1, ease: 'none' });
    }, wrapRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <div ref={wrapRef} className={`relative overflow-hidden rounded-3xl border border-[#E3E7EE] bg-[#FFFCF5] ${className}`}>
      {/* Layer 1 & 2: Architectural outline + pencil hatching */}
      <svg
        viewBox="0 0 640 400"
        fill="none"
        aria-hidden="true"
        className="w-full h-auto block"
      >
        <g ref={outlineRef} stroke="#102443" strokeWidth="2" strokeLinecap="round">
          <path d="M40 330H600" />
          <path d="M88 330V150H235V330" />
          <path d="M265 330V108H430V330" />
          <path d="M455 330V172H565V330" />
          <rect x="115" y="182" width="38" height="44" rx="4" />
          <rect x="172" y="182" width="38" height="44" rx="4" />
          <rect x="302" y="148" width="92" height="58" rx="6" />
          <path d="M318 232H378V330H318Z" />
          <circle cx="515" cy="112" r="24" />
        </g>
        <g ref={shadingRef} stroke="#58677C" strokeWidth="1.1" strokeDasharray="4 4">
          <path d="M98 164L222 164M98 242L222 242M278 126L416 126M468 188L552 188" />
        </g>
      </svg>

      {/* Layer 3: Color artwork progressive sweep */}
      <div
        ref={colorMaskRef}
        className="absolute inset-0 bg-[#FFFCF5]"
        style={reducedMotion ? { clipPath: 'inset(0% 0% 0% 0%)' } : undefined}
      >
        <img
          src={colorSrc}
          alt={alt}
          loading="lazy"
          className="w-full h-full object-cover mix-blend-multiply"
        />
      </div>

      {/* Layer 4: Final badge highlight */}
      <div
        ref={highlightRef}
        className="absolute bottom-4 right-4 px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-sm"
        style={{ backgroundColor: '#DDF5E9', color: '#16805B', border: '1px solid rgba(22, 128, 91, 0.25)' }}
      >
        <span className="w-2 h-2 rounded-full bg-[#16805B]" />
        Sketch to Digital Record
      </div>
    </div>
  );
};

export default SketchToColor;
