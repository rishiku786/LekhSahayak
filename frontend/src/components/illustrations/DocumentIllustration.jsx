import React from 'react';

/**
 * Editorial SVG showing handwritten civic notes turning into a structured official document
 * with pencil-sketched highlights and a routing badge.
 */
const DocumentIllustration = ({
  badgeLabel = 'Public Works • High Priority',
  trackingSample = 'LS-2026-DEMO',
  className = '',
}) => {
  return (
    <div className={`relative select-none ${className}`} aria-hidden="true">
      <svg viewBox="0 0 320 230" className="w-full h-auto drop-shadow-sm">
        {/* Paper shadow sheet */}
        <rect x="34" y="18" width="248" height="196" rx="14" fill="#F8F5EC" stroke="#D2DAE6" strokeWidth="1.5" />
        {/* Main crisp paper card */}
        <rect x="26" y="10" width="248" height="196" rx="14" fill="#FFFFFF" stroke="#102443" strokeWidth="2" />

        {/* Header bar */}
        <rect x="44" y="28" width="88" height="22" rx="11" fill="#EAF3FF" />
        <text x="54" y="43" fill="#2457E6" fontSize="10.5" fontWeight="700" fontFamily="Inter, sans-serif">
          {trackingSample}
        </text>
        <circle cx="246" cy="39" r="9" fill="#DDF5E9" stroke="#16805B" strokeWidth="1.5" />
        <path d="M242 39 L245 42 L251 36" fill="none" stroke="#16805B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

        {/* Document title */}
        <rect x="44" y="64" width="160" height="10" rx="5" fill="#102443" />
        {/* Yellow highlighter accent stroke */}
        <rect x="44" y="84" width="196" height="12" rx="4" fill="#FFBC42" fillOpacity="0.32" />
        <rect x="48" y="87" width="142" height="6" rx="3" fill="#263449" />

        {/* Supporting text lines */}
        <rect x="44" y="108" width="206" height="6" rx="3" fill="#D2DAE6" />
        <rect x="44" y="122" width="184" height="6" rx="3" fill="#D2DAE6" />
        <rect x="44" y="136" width="132" height="6" rx="3" fill="#E3E7EE" />

        {/* Department tag pill */}
        <rect x="44" y="158" width="182" height="28" rx="9" fill="#F8F5EC" stroke="#E3E7EE" strokeWidth="1.5" />
        <circle cx="59" cy="172" r="5" fill="#2457E6" />
        <text x="72" y="176" fill="#102443" fontSize="10.5" fontWeight="600" fontFamily="Inter, sans-serif">
          {badgeLabel}
        </text>

        {/* Small floating paper plane corner accent */}
        <g transform="translate(248, 152) rotate(-14)">
          <path d="M0 16 L36 0 L22 30 L15 18 Z" fill="#EAF3FF" stroke="#2457E6" strokeWidth="2" strokeLinejoin="round" />
          <path d="M15 18 L36 0" stroke="#2457E6" strokeWidth="1.5" />
        </g>
      </svg>
    </div>
  );
};

export default DocumentIllustration;
