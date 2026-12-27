import React, { useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const CATEGORIES = [
  {
    label: 'Roads & Potholes',
    bg: '#FFE4D1',
    icon: (
      <svg viewBox="0 0 32 32" className="w-7 h-7" fill="none" aria-hidden="true">
        <path d="M10 26 L14 8 H18 L22 26 Z" fill="#FFBC42" stroke="#102443" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M12.5 16 H19.5 M11.5 21 H20.5" stroke="#102443" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M6 26 H26" stroke="#102443" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    label: 'Water Supply',
    bg: '#EAF3FF',
    icon: (
      <svg viewBox="0 0 32 32" className="w-7 h-7" fill="none" aria-hidden="true">
        <path d="M7 14 H19 V19 H14" stroke="#102443" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M15 9 V14 M12 9 H18" stroke="#102443" strokeWidth="2" strokeLinecap="round" />
        <path d="M22 18 C22 18 26 22 26 24.5 C26 26.5 24.2 28 22 28 C19.8 28 18 26.5 18 24.5 C18 22 22 18 22 18 Z" fill="#2457E6" stroke="#102443" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    label: 'Electricity',
    bg: '#FFF6DF',
    icon: (
      <svg viewBox="0 0 32 32" className="w-7 h-7" fill="none" aria-hidden="true">
        <path d="M16 5 C11.5 5 8 8.5 8 13 C8 16 9.8 18.5 12 20 V23 H20 V20 C22.2 18.5 24 16 24 13 C24 8.5 20.5 5 16 5 Z" fill="#FFBC42" stroke="#102443" strokeWidth="1.8" />
        <path d="M13 26 H19" stroke="#102443" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    label: 'Sanitation',
    bg: '#DDF5E9',
    icon: (
      <svg viewBox="0 0 32 32" className="w-7 h-7" fill="none" aria-hidden="true">
        <rect x="9" y="10" width="14" height="16" rx="2" fill="#DDF5E9" stroke="#102443" strokeWidth="1.8" />
        <path d="M7 10 H25 M13 7 H19 M13 15 V22 M19 15 V22" stroke="#16805B" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    label: 'Streetlights',
    bg: '#EEE9FF',
    icon: (
      <svg viewBox="0 0 32 32" className="w-7 h-7" fill="none" aria-hidden="true">
        <path d="M12 27 V10 C12 7 15 6 19 8" stroke="#102443" strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="21" cy="9" rx="4" ry="2.2" fill="#FFBC42" stroke="#102443" strokeWidth="1.6" />
        <path d="M18 14 L16 18 M21 14 V19 M24 14 L26 18" stroke="#FFBC42" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    label: 'Drainage',
    bg: '#EAF3FF',
    icon: (
      <svg viewBox="0 0 32 32" className="w-7 h-7" fill="none" aria-hidden="true">
        <rect x="5" y="12" width="22" height="8" rx="3" fill="#EAF3FF" stroke="#102443" strokeWidth="1.8" />
        <path d="M10 12 V20 M16 12 V20 M22 12 V20" stroke="#2457E6" strokeWidth="1.8" />
      </svg>
    ),
  },
  {
    label: 'Public Infrastructure',
    bg: '#F8F5EC',
    icon: (
      <svg viewBox="0 0 32 32" className="w-7 h-7" fill="none" aria-hidden="true">
        <path d="M6 25 H26 M8 25 V14 M16 25 V14 M24 25 V14 M5 14 L16 7 L27 14 Z" fill="#FFE4D1" stroke="#102443" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    ),
  },
];

const CategoryMarquee = () => {
  const reducedMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);

  const isPaused = reducedMotion || paused || hovered;
  const items = reducedMotion ? CATEGORIES : [...CATEGORIES, ...CATEGORIES];

  return (
    <section
      aria-label="Supported civic complaint categories"
      className="bg-[#F8F5EC] border-y border-[#E3E7EE] py-5 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 mb-3">
        <p className="text-xs font-semibold text-[#58677C]">
          Civic categories supported across municipal departments
        </p>
        {!reducedMotion && (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Resume category scroll' : 'Pause category scroll'}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#E3E7EE] bg-[#FFFFFF] text-xs font-semibold text-[#102443] hover:border-[#2457E6] cursor-pointer"
          >
            {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            <span>{paused ? 'Play' : 'Pause'}</span>
          </button>
        )}
      </div>

      <div
        className={reducedMotion ? 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap gap-3' : 'overflow-x-auto sm:overflow-hidden no-scrollbar'}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
      >
        <div className={reducedMotion ? 'flex flex-wrap gap-3' : `marquee-track gap-4 px-4 ${isPaused ? 'is-paused' : ''}`}>
          {items.map((cat, idx) => (
            <div
              key={`${cat.label}-${idx}`}
              tabIndex={idx < CATEGORIES.length ? 0 : -1}
              className="inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl border border-[#E3E7EE] bg-[#FFFFFF] shadow-xs flex-shrink-0"
            >
              <span
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: cat.bg }}
              >
                {cat.icon}
              </span>
              <span className="font-heading text-base font-bold text-[#102443] whitespace-nowrap">
                {cat.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default CategoryMarquee;
