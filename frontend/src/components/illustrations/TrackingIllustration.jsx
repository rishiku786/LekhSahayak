import React from 'react';

/**
 * Hand-drawn style mini tracking map + timeline illustration for cards & empty/loading states.
 */
const TrackingIllustration = ({ className = '' }) => {
  return (
    <div className={`relative select-none ${className}`} aria-hidden="true">
      <svg viewBox="0 0 320 200" className="w-full h-auto">
        <rect x="12" y="12" width="296" height="176" rx="18" fill="#F8F5EC" stroke="#D2DAE6" strokeWidth="1.5" />
        {/* Street grid */}
        <path d="M36 62 H284 M36 124 H284 M96 28 V172 M214 28 V172" stroke="#E3E7EE" strokeWidth="6" strokeLinecap="round" />
        {/* Green park block */}
        <rect x="114" y="76" width="84" height="36" rx="8" fill="#DDF5E9" />
        {/* Dotted travel route */}
        <path
          d="M62 140 C94 140, 108 92, 158 92 C204 92, 218 54, 254 54"
          fill="none"
          stroke="#2457E6"
          strokeWidth="3"
          strokeDasharray="6 6"
          strokeLinecap="round"
        />
        {/* Citizen location marker */}
        <g transform="translate(48, 114)">
          <circle cx="14" cy="26" r="10" fill="#FFBC42" fillOpacity="0.3" />
          <path d="M14 2 C7.4 2 2 7.4 2 14 C2 23 14 34 14 34 C14 34 26 23 26 14 C26 7.4 20.6 2 14 2 Z" fill="#2457E6" />
          <circle cx="14" cy="14" r="4.5" fill="#FFFFFF" />
        </g>
        {/* Resolved destination marker */}
        <g transform="translate(240, 34)">
          <circle cx="14" cy="20" r="14" fill="#DDF5E9" stroke="#16805B" strokeWidth="2" />
          <path d="M8 20 L12.5 24.5 L20.5 16" fill="none" stroke="#16805B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
    </div>
  );
};

export default TrackingIllustration;
