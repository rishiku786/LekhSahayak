import React from 'react';
import indianCityImg from '../../assets/illustrations/indian-city.webp';

/**
 * Reusable Indian City & Neighbourhood SVG + WebP editorial scene.
 * Supports optional sky backdrop, clouds, birds, and clean foreground blending.
 */
const CityIllustration = ({
  className = '',
  showSkyElements = true,
  withBlend = true,
}) => {
  return (
    <div className={`relative select-none ${className}`}>
      {showSkyElements && (
        <svg
          viewBox="0 0 640 120"
          className="w-full h-auto pointer-events-none mb-2"
          aria-hidden="true"
        >
          {/* Soft hand-drawn clouds */}
          <g className="animate-float-slow" fill="none" stroke="#B8C4D6" strokeWidth="2" strokeLinecap="round">
            <path d="M58 64 C52 50, 74 42, 86 52 C94 40, 118 44, 120 58 C132 58, 134 72, 118 72 L64 72 C50 72, 48 64, 58 64 Z" fill="#FFFFFF" fillOpacity="0.85" />
            <path d="M460 44 C455 32, 474 26, 484 34 C492 24, 514 28, 516 40 C526 40, 528 52, 514 52 L466 52 C454 52, 452 44, 460 44 Z" fill="#FFFFFF" fillOpacity="0.85" />
          </g>
          {/* Small hand-drawn birds */}
          <g fill="none" stroke="#58677C" strokeWidth="1.8" strokeLinecap="round">
            <path d="M235 46 Q242 38 249 46 Q256 38 263 46" />
            <path d="M278 30 Q283 24 288 30 Q293 24 298 30" />
            <path d="M370 58 Q376 51 382 58 Q388 51 394 58" />
          </g>
          {/* Sun & warm doodle rays */}
          <circle cx="568" cy="48" r="18" fill="#FFBC42" fillOpacity="0.28" stroke="#FFBC42" strokeWidth="2" />
          <path d="M568 20 L568 12 M596 48 L604 48 M588 28 L594 22 M548 28 L542 22" stroke="#FFBC42" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}
      <img
        src={indianCityImg}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className={`w-full h-auto object-contain ${withBlend ? 'mix-blend-multiply' : ''}`}
      />
    </div>
  );
};

export default CityIllustration;
