import React from 'react';

const BrandLogo = ({ size = 38, showWordmark = true, className = '' }) => {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 44 44"
        fill="none"
        aria-hidden="true"
        className="flex-shrink-0"
      >
        {/* Document base */}
        <rect x="7" y="5" width="24" height="31" rx="5" fill="#FFFFFF" stroke="#102443" strokeWidth="2.2" />
        {/* Speech bubble notch / accent */}
        <path d="M13 14 H25" stroke="#102443" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M13 20 H21" stroke="#FFBC42" strokeWidth="2.8" strokeLinecap="round" />
        {/* Location marker badge */}
        <path
          d="M32 17 C28.7 17 26 19.7 26 23 C26 27.2 32 33 32 33 C32 33 38 27.2 38 23 C38 19.7 35.3 17 32 17 Z"
          fill="#2457E6"
          stroke="#102443"
          strokeWidth="1.8"
        />
        <circle cx="32" cy="23" r="2.2" fill="#FFFCF5" />
        {/* Pencil nib accent */}
        <path d="M12 28 L19 28 L23 24 L20 21 L12 28 Z" fill="#FFBC42" stroke="#102443" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
      {showWordmark && (
        <span className="font-heading text-xl font-extrabold tracking-tight text-[#102443]">
          Lekh<span className="text-[#2457E6]">Sahayak</span>
        </span>
      )}
    </span>
  );
};

export default BrandLogo;
